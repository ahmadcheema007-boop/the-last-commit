// src/types.ts
// Shared shapes for challenge data and engine results.

// A variable the checker expects to find after the player's code runs.
// `type` is the Python type name, e.g. "str", "int", "bool".
export type ExpectedVar = {
  value: string | number | boolean;
  type: string;
};

// One test case. `values` fills the {placeholders} in the challenge's setup code.
export type ChallengeTest = {
  values?: Record<string, string | number>;
  expectOutput?: string;
  expectVars?: Record<string, ExpectedVar>;
};

// Everything the game needs to show and check one coding challenge.
export type Challenge = {
  id: string;
  title: string;
  goal: string;
  lesson: string;
  starter: string;
  setup?: string;
  setupPreview?: string; // read-only lines shown above the editor, e.g. "time = 2359"
  tests: ChallengeTest[];
  hints: string[];
  mustContain?: string;
  mustContainMessage?: string;
  timeoutMessage?: string;
};

// What the engine reports about one variable after a run.
// Plain values (str, int, float, bool, None) come back as themselves;
// anything else (a list, say) comes back as its Python repr() text.
export type VarInfo =
  | { found: false }
  | { found: true; type: string; value: string | number | boolean | null };
