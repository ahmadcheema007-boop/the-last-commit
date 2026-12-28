// src/components/CodeTerminal.tsx
// The Archive terminal: the code editor, the Run button and the output console.
// Used by both the challenge screen and the boss fight.
// Whatever is put between <CodeTerminal> and </CodeTerminal> (the verdict)
// appears under the Run button.
import { useEffect, useRef, useState, type ReactNode } from "react";
import Editor, { type OnMount } from "@monaco-editor/react";
import { checkChallenge, type CheckResult } from "../engine/checker";
import { getGameState, saveCode } from "../engine/gameState";
import { isReady, whenReady } from "../engine/runner";
import { playSound } from "../engine/sounds";
import type { Challenge } from "../types";

// The editor and Monaco itself, as Monaco hands them to onMount.
type MonacoEditor = Parameters<OnMount>[0];
type Monaco = Parameters<OnMount>[1];

// Macs use ⌘ where Windows and Linux use Ctrl, and Monaco's "Tab leaves the
// editor" switch is Ctrl+Shift+M there instead of Ctrl+M.
const IS_MAC = /Mac|iPhone|iPad/.test(navigator.userAgent);
const KEYS_NOTE = IS_MAC
  ? "⌘ + Enter runs your code · Ctrl + Shift + M, then Tab, leaves the editor"
  : "Ctrl + Enter runs your code · Ctrl + M, then Tab, leaves the editor";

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
  const [reconnecting, setReconnecting] = useState(false); // Python is reloading (after a time-out)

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

  // `codeNow` is the code to run: what's saved in `code`, unless Ctrl+Enter
  // passes the editor's text directly (it can be newer than `code` for a moment).
  async function handleRun(codeNow = code) {
    if (running || disabled) return; // Ctrl+Enter works even when the button is greyed out
    playSound("keys");
    setRunning(true);
    // After an endless loop the runner starts a fresh Python, which takes a few
    // seconds to load. Say so, instead of a "Running..." that seems stuck.
    if (!isReady()) {
      setReconnecting(true);
      whenReady().finally(() => setReconnecting(false)).catch(() => {});
    }
    markLine(undefined);
    if (remember) saveCode(challenge.id, codeNow);
    onChecked(null); // clear the old verdict while the new run is going
    let checked: CheckResult;
    try {
      checked = await checkChallenge(challenge, codeNow);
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

  // Ctrl+Enter is set up once, when the editor appears, so it can't call
  // handleRun directly: it would keep the very first version, which sees the
  // starter code forever. Instead it calls whatever this box holds, and the box
  // is refilled with the latest handleRun after every render.
  const runLatest = useRef(handleRun);
  useEffect(() => {
    runLatest.current = handleRun;
  });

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
          loading={<p className="editor-loading">Opening the Archive terminal...</p>}
          onMount={(editor, monaco) => {
            editorRef.current = editor;
            monacoRef.current = monaco;
            // Ctrl+Enter (⌘+Enter on a Mac) runs the code without leaving the editor.
            editor.addCommand(monaco.KeyMod.CtrlCmd | monaco.KeyCode.Enter, () => runLatest.current(editor.getValue()));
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
            ariaLabel: "Python code editor. " + KEYS_NOTE, // read out by screen readers
          }}
        />
      </div>

      <div className="run-row">
        <button className="run-button" onClick={() => handleRun()} disabled={running || disabled}>
          {reconnecting ? "Reconnecting to the Archive..." : running ? "Running..." : "Run"}
        </button>
        <p className="keys-note">{KEYS_NOTE}</p>
      </div>

      {/* aria-live: screen readers announce the verdict as soon as it appears. */}
      <div aria-live="polite">{children}</div>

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
