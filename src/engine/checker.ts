// src/engine/checker.ts
// Decides whether the player's code solves a challenge, and if not, says why in plain words.
import { explainError, type FriendlyError } from "./errors";
import { runPython, type RunResult } from "./runner";
import type { Challenge, ChallengeTest } from "../types";

export type CheckResult = {
  passed: boolean;
  reason?: string; // the first problem found, written for the player
  run?: RunResult; // the run to show in the console (the failing one, or the last one)
  error?: FriendlyError; // when Python itself stopped with an error: the editor line and the real error
};

// Runs every test for a challenge. Stops at the first problem.
export async function checkChallenge(challenge: Challenge, playerCode: string): Promise<CheckResult> {
  // First, make sure the player used the required idea (e.g. a for loop). This
  // comes before running anything, so deleting the loop gets the story message
  // ("Keep ZERO's while loop") instead of a confusing output message.
  // The code still runs once (with the first test's setup), so the console shows
  // what it printed.
  if (challenge.mustContain && !containsWord(playerCode, challenge.mustContain)) {
    return {
      passed: false,
      reason: challenge.mustContainMessage ?? `Your code needs to use ${challenge.mustContain}.`,
      run: await runPython(withSetup(challenge, challenge.tests[0], playerCode)),
    };
  }

  let lastRun: RunResult | undefined;

  for (const test of challenge.tests) {
    const fullCode = withSetup(challenge, test, playerCode);
    const varNames = Object.keys(test.expectVars ?? {});

    const run = await runPython(fullCode, varNames);
    lastRun = run;

    // Python stopped with an error (not a time-out): explain it in plain English.
    // The setup lines came first, so Python's line numbers are that many too high.
    // A syntax or indentation mistake doesn't depend on the test's values, so it
    // gets no "When time = ..." in front.
    if (!run.ok && !run.timedOut) {
      const error = explainError(run.error ?? "", countSetupLines(challenge), fullCode);
      const prefix = error.beforeRun ? "" : whenPrefix(test);
      return { passed: false, reason: prefix + error.message, run, error };
    }

    const problem = findProblem(challenge, test, run);
    if (problem) {
      return { passed: false, reason: whenPrefix(test) + problem, run };
    }
  }

  return { passed: true, run: lastRun };
}

// The code that actually runs for one test: the challenge's setup lines (with
// this test's values filled in), then the player's code.
function withSetup(challenge: Challenge, test: ChallengeTest | undefined, playerCode: string): string {
  const setup = fillPlaceholders(challenge.setup ?? "", test?.values ?? {});
  return setup ? setup + "\n" + playerCode : playerCode;
}

// How many lines the setup adds before the player's code (0 if there's none).
// Filling in a test's values never adds lines, so the template can be counted.
function countSetupLines(challenge: Challenge): number {
  return challenge.setup ? challenge.setup.split("\n").length : 0;
}

// True if `word` appears in `code` as a whole word: "for" matches "for i in ..."
// but not "format" or "before". A boundary is only required on a side of `word`
// that is a letter, digit or underscore, so symbols like "+=" still work.
function containsWord(code: string, word: string): boolean {
  const escaped = word.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const start = /^\w/.test(word) ? "(?<!\\w)" : "";
  const end = /\w$/.test(word) ? "(?!\\w)" : "";
  return new RegExp(start + escaped + end).test(code);
}

// Replaces {name} in the setup code with the test's value for name.
// Braces with no matching value are left alone, so Python like f"{x}" survives.
function fillPlaceholders(setup: string, values: Record<string, string | number>): string {
  return setup.replace(/\{(\w+)\}/g, (match, key: string) =>
    Object.hasOwn(values, key) ? String(values[key]) : match,
  );
}

// Looks at one run and returns the first thing wrong with it, or null if it's all good.
function findProblem(challenge: Challenge, test: ChallengeTest, run: RunResult): string | null {
  if (run.timedOut) {
    return challenge.timeoutMessage ?? run.error ?? "Your code took too long to finish.";
  }
  if (!run.ok) {
    return "Your code hit an error. Check the console below for details.";
  }

  if (test.expectOutput !== undefined) {
    const actual = run.output.trim();
    const expected = test.expectOutput.trim();
    if (actual !== expected) {
      if (actual === "" && expected.includes("\n")) {
        return `Nothing was printed. Expected ${expected.split("\n").length} lines, starting with "${expected.split("\n")[0]}".`;
      }
      if (actual === "") return `Nothing was printed. Expected: ${expected}`;
      if (expected.includes("\n") || actual.includes("\n")) return describeLineDifference(expected, actual);
      return `Expected the output "${expected}", but got "${actual}".`;
    }
  }

  for (const [name, expected] of Object.entries(test.expectVars ?? {})) {
    const actual = run.vars?.[name];
    if (!actual || !actual.found) {
      return `There's no variable called ${name} yet.`;
    }
    if (actual.type !== expected.type || actual.value !== expected.value) {
      return `${name} should be ${describe(expected.type, expected.value)}, but it's ${describe(actual.type, actual.value)}.`;
    }
  }

  return null;
}

// For output with several lines (like 0 to 59), quoting all of it would fill the
// screen. Instead, point at the first line that's different: a line that's
// wrong, one that's missing at the end, or one too many.
function describeLineDifference(expected: string, actual: string): string {
  const want = expected.split("\n");
  const got = actual.split("\n");
  let i = 0;
  while (i < want.length && i < got.length && want[i] === got[i]) i++;
  const lines = (n: number) => `${n} line${n === 1 ? "" : "s"}`;

  if (i >= want.length) {
    return `Your output has ${lines(got.length)}, but it should stop after ${lines(want.length)}. The extra line ${i + 1} is "${got[i]}".`;
  }
  if (i >= got.length) {
    return `Your output stops after ${lines(got.length)}, but it should have ${lines(want.length)}. The missing line ${i + 1} is "${want[i]}".`;
  }
  return `Line ${i + 1} of the output should be "${want[i]}", but it's "${got[i]}".`;
}

// Turns a Python type and value into friendly words, e.g. "the text 'Noor'".
function describe(type: string, value: string | number | boolean | null): string {
  switch (type) {
    case "str":
      return `the text '${value}'`;
    case "int":
      return `the number ${value}`;
    case "float":
      // 12.0 arrives in JavaScript as 12, so add the ".0" back to show it's a decimal.
      return `the number ${Number.isInteger(value) ? `${value}.0` : value}`;
    case "bool":
      return value ? "True" : "False";
    case "NoneType":
      return "None";
    default:
      return `a ${type}: ${value}`;
  }
}

// For tests with values, says which case failed, e.g. "When health = 50: ".
function whenPrefix(test: ChallengeTest): string {
  const entries = Object.entries(test.values ?? {});
  if (entries.length === 0) return "";
  return `When ${entries.map(([key, value]) => `${key} = ${value}`).join(", ")}: `;
}
