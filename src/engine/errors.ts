// src/engine/errors.ts
// Turns Python's error messages into plain English, with the line number the
// player sees in the editor.
//
// A Python error from Pyodide looks like this (shortened):
//   PythonError: Traceback (most recent call last):
//     File "/lib/python314.zip/_pyodide/_base.py", line 597, in eval_code_async
//     ...
//     File "<exec>", line 3, in <module>
//   NameError: name 'second' is not defined. Did you mean: 'seconds'?
// "<exec>" is the player's code; the lines above it are Pyodide's own insides.
// The last line is the error itself: its type, a colon, then Python's message.

export type FriendlyError = {
  message: string; // plain English, for the player
  line?: number; // the line in the editor, when Python said which one
  realError: string; // Python's own error, without Pyodide's insides
  beforeRun: boolean; // true for mistakes Python finds before running anything (syntax, indentation)
};

// Words that always exist in Python, for "did you mean...?" suggestions.
const BUILT_IN_NAMES = [
  "print", "range", "len", "str", "int", "float", "bool", "input", "True", "False",
  "None", "and", "or", "not", "if", "else", "elif", "while", "for", "in", "break",
];

// setupLines: how many lines the checker put before the player's code (the
// Archive's locked lines). Python counts those too, so they are taken away.
export function explainError(raw: string, setupLines: number, code: string): FriendlyError {
  const lines = raw.split("\n");

  // The LAST mention of "<exec>" is where the player's code went wrong.
  const execIndex = lines.findLastIndex((text) => text.includes('File "<exec>"'));
  const pythonLine = Number(lines[execIndex]?.match(/line (\d+)/)?.[1]);
  const toEditorLine = (n: number) => (n - setupLines >= 1 ? n - setupLines : undefined);
  const line = Number.isNaN(pythonLine) ? undefined : toEditorLine(pythonLine);

  // The error itself: the last line shaped like "SomethingError: message".
  const errorText = lines.findLast((text) => /^\w+(Error|Exception)\b/.test(text)) ?? "";
  const [, type = "Error", detail = ""] = errorText.match(/^(\w+):?\s*(.*)$/) ?? [];

  // What the player sees under "Show the real error". Runtime errors get
  // Python's usual "Traceback" heading; syntax errors (found before the code
  // runs) don't have one.
  const fromExec = execIndex >= 0 ? lines.slice(execIndex).join("\n") : errorText || raw;
  const realError = fromExec.includes(", in <module>")
    ? `Traceback (most recent call last):\n${fromExec}`
    : fromExec;

  const explanation = describe(type, detail, code, toEditorLine);
  const message = line
    ? `Line ${line}: ${explanation}`
    : explanation[0].toUpperCase() + explanation.slice(1); // no line: start with a capital
  // Syntax and indentation mistakes are found while Python reads the code,
  // before any of it runs, so they're the same whatever values a test uses.
  const beforeRun = ["SyntaxError", "IndentationError", "TabError"].includes(type);
  return { message, line, realError, beforeRun };
}

// The plain-English explanation for one kind of error.
function describe(
  type: string,
  detail: string,
  code: string,
  toEditorLine: (n: number) => number | undefined,
): string {
  if (type === "SyntaxError") {
    if (detail.startsWith("expected ':'")) {
      return "a colon (:) is missing at the end. Lines that start with if, else, while or for must end with a colon.";
    }
    if (detail.startsWith("unterminated string literal")) {
      return 'this text has an opening quote but no closing one. Text needs a quote at both ends, like "hello".';
    }
    const unclosed = detail.match(/^'(.)' was never closed/);
    if (unclosed) {
      const closer = { "(": ")", "[": "]", "{": "}" }[unclosed[1]] ?? "";
      return `this line opens a bracket ${unclosed[1]} that is never closed. Add the matching ${closer}.`;
    }
    if (detail.includes("Maybe you meant '=='")) {
      return "= puts a value in a box. To ask \"is it equal to?\", use == instead.";
    }
    return "Python couldn't understand this line. Look for a missing bracket, quote or colon on it, or on the line above.";
  }

  if (type === "IndentationError" || type === "TabError") {
    const after = detail.match(/expected an indented block after '(\w+)' statement on line (\d+)/);
    if (after) {
      const owner = toEditorLine(Number(after[2]));
      const where = owner ? ` on line ${owner}` : "";
      return `this line should be indented (pushed in with spaces), because it belongs inside the ${after[1]}${where}.`;
    }
    if (detail.startsWith("unexpected indent")) {
      return "this line is pushed in, but it shouldn't be. Only lines inside an if, else, while or for are indented.";
    }
    if (detail.startsWith("unindent does not match")) {
      return "this line's indentation doesn't line up with the lines above it. Lines in the same block need exactly the same number of spaces.";
    }
    if (type === "TabError") {
      return "this line mixes tabs and spaces for indentation. Use spaces only.";
    }
    return "the indentation (the spaces at the start of the line) is wrong here.";
  }

  if (type === "NameError") {
    const name = detail.match(/name '(\w+)' is not defined/)?.[1] ?? "that name";
    // Python 3.14 often suggests a name itself; if not, look for one.
    const suggestion = detail.match(/Did you mean: '(\w+)'\?/)?.[1] ?? similarName(name, code);
    const hint = suggestion ? ` Did you mean ${suggestion}?` : " Check the spelling, or create it first.";
    return `${name} isn't a variable or command Python knows yet.${hint}`;
  }

  if (type === "TypeError") {
    if (detail.startsWith("can only concatenate str") || /unsupported operand type\(s\) for \+: '(int|float)' and 'str'/.test(detail)) {
      return "this line tries to join text and a number with +. Python can't add them together. Turn the number into text with str(...), or separate them with a comma inside print(...).";
    }
    const compare = detail.match(/'(.+)' not supported between instances of '(\w+)' and '(\w+)'/);
    if (compare && compare[2] !== compare[3]) {
      return `this line compares a ${typeName(compare[2])} with a ${typeName(compare[3])} using ${compare[1]}. Python can only compare the same kinds of values, like two numbers.`;
    }
    if (detail.startsWith("unsupported operand type")) {
      return "this line mixes values that can't go together with that operator, like text and a number.";
    }
  }

  if (type === "ZeroDivisionError") {
    return "this line divides by zero, which has no answer in math or in Python. Check the number after the /.";
  }

  const article = /^[AEIOU]/.test(type) ? "an" : "a";
  return `Python stopped with ${article} ${type}: ${detail}`;
}

function typeName(pythonType: string): string {
  return { str: "text", int: "number", float: "number", bool: "True/False value" }[pythonType] ?? pythonType;
}

// A name in the player's code (or a Python word) that `name` is probably a typo
// of: the same letters in different case, or one letter added, missing or changed.
function similarName(name: string, code: string): string | undefined {
  const candidates = new Set([...BUILT_IN_NAMES, ...(code.match(/[A-Za-z_]\w*/g) ?? [])]);
  candidates.delete(name);
  for (const candidate of candidates) {
    if (candidate.toLowerCase() === name.toLowerCase() || oneEditApart(candidate, name)) {
      return candidate;
    }
  }
  return undefined;
}

// True if the two words differ by exactly one letter added, removed or changed.
function oneEditApart(a: string, b: string): boolean {
  if (Math.abs(a.length - b.length) > 1) return false;
  let i = 0;
  while (i < a.length && i < b.length && a[i] === b[i]) i++;
  // From the first difference on, the rest must match after one edit.
  return (
    a.slice(i + 1) === b.slice(i + 1) || // one letter changed
    a.slice(i + 1) === b.slice(i) || // a has an extra letter
    a.slice(i) === b.slice(i + 1) // b has an extra letter
  );
}
