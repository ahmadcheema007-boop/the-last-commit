// src/components/CodeTerminal.tsx
// The Archive terminal: the code editor, the Run button and the output console.
// Used by both the challenge screen and the boss fight.
// Whatever is put between <CodeTerminal> and </CodeTerminal> (the verdict)
// appears under the Run button.
import { useRef, useState, type ReactNode } from "react";
import Editor, { type OnMount } from "@monaco-editor/react";
import { checkChallenge, type CheckResult } from "../engine/checker";
import { getGameState, saveCode } from "../engine/gameState";
import { playSound } from "../engine/sounds";
import type { Challenge } from "../types";

// The editor and Monaco itself, as Monaco hands them to onMount.
type MonacoEditor = Parameters<OnMount>[0];
type Monaco = Parameters<OnMount>[1];

type CodeTerminalProps = {
  challenge: Challenge; // the starter code, the locked lines and the tests
  onChecked: (result: CheckResult | null) => void; // null when a new run starts
  disabled?: boolean; // true = the Run button can't be pressed
  remember?: boolean; // true = save the code on every Run and bring it back next time
  children?: ReactNode;
};

function CodeTerminal({ challenge, onChecked, disabled = false, remember = false, children }: CodeTerminalProps) {
  // Start with the saved code if there is some, otherwise the starter code.
  // (The function form means this only runs once, when the terminal appears.)
  const [code, setCode] = useState(() => (remember && getGameState().code[challenge.id]) || challenge.starter);
  const [result, setResult] = useState<CheckResult | null>(null); // for the console
  const [running, setRunning] = useState(false);

  // The editor, plus its error-line highlight (a Monaco "decoration").
  const editorRef = useRef<MonacoEditor | null>(null);
  const monacoRef = useRef<Monaco | null>(null);
  const highlight = useRef<ReturnType<MonacoEditor["createDecorationsCollection"]> | null>(null);

  // Marks one line red in the editor and scrolls to it, or clears the mark.
  function markLine(line: number | undefined) {
    const editor = editorRef.current;
    const monaco = monacoRef.current;
    if (!editor || !monaco) return;
    highlight.current?.clear();
    if (line === undefined) return;
    highlight.current = editor.createDecorationsCollection([
      {
        range: new monaco.Range(line, 1, line, 1),
        options: { isWholeLine: true, className: "error-line", linesDecorationsClassName: "error-line-marker" },
      },
    ]);
    editor.revealLineInCenterIfOutsideViewport(line);
  }

  async function handleRun() {
    playSound("keys");
    setRunning(true);
    markLine(undefined);
    if (remember) saveCode(challenge.id, code);
    onChecked(null); // clear the old verdict while the new run is going
    let checked: CheckResult;
    try {
      checked = await checkChallenge(challenge, code);
    } catch (err) {
      checked = {
        passed: false,
        reason: "Something went wrong while checking your code.",
        run: { ok: false, output: "", error: String(err) },
      };
    }
    setResult(checked);
    setRunning(false);
    markLine(checked.error?.line);
    onChecked(checked);
  }

  const run = result?.run;
  const setupLines = challenge.setup ? challenge.setup.split("\n").length : 0;

  return (
    <section className="terminal">
      <div className="terminal-header">ARCHIVE // TERMINAL</div>
      <div className="editor-frame">
        {challenge.setupPreview && (
          <div className="setup-preview">
            <pre>{challenge.setupPreview}</pre>
            <p className="setup-note">🔒 Set by the Archive. It will test different values.</p>
          </div>
        )}
        <Editor
          height="300px"
          language="python"
          theme="vs-dark"
          value={code}
          onChange={(value) => {
            setCode(value ?? "");
            markLine(undefined); // the code changed, so the old mark may be wrong
          }}
          onMount={(editor, monaco) => {
            editorRef.current = editor;
            monacoRef.current = monaco;
            // If JetBrains Mono finishes loading after the editor appears,
            // re-measure so the cursor lines up with the letters.
            document.fonts.ready.then(() => monaco.editor.remeasureFonts());
          }}
          options={{
            fontSize: 16,
            fontFamily: "'JetBrains Mono', monospace",
            wordWrap: "on",
            minimap: { enabled: false },
            automaticLayout: true,
          }}
        />
      </div>

      <button className="run-button" onClick={handleRun} disabled={running || disabled}>
        {running ? "Running..." : "Run"}
      </button>

      {children}

      <div className="console">
        <pre>{run?.output}</pre>
        {result?.error ? (
          // A Python error: the plain-English version is in the verdict above.
          // Python's own message is one click away, because reading real errors
          // is a skill worth learning.
          <details className="real-error">
            <summary>Show the real error</summary>
            <pre className="console-error">{result.error.realError}</pre>
            {setupLines > 0 && (
              <p className="real-error-note">
                Python also counts the Archive's {setupLines} locked line{setupLines > 1 ? "s" : ""} at
                the top, so its line numbers are {setupLines} higher than the editor's.
              </p>
            )}
          </details>
        ) : (
          run?.error && <pre className="console-error">{run.error}</pre>
        )}
      </div>
    </section>
  );
}

export default CodeTerminal;
