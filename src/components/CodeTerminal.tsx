// src/components/CodeTerminal.tsx
// The Archive terminal: the code editor, the Run button and the output console.
// Used by both the challenge screen and the boss fight.
// Whatever is put between <CodeTerminal> and </CodeTerminal> (the verdict)
// appears under the Run button.
import { useState, type ReactNode } from "react";
import Editor from "@monaco-editor/react";
import { checkChallenge, type CheckResult } from "../engine/checker";
import type { Challenge } from "../types";

type CodeTerminalProps = {
  challenge: Challenge; // the starter code, the locked lines and the tests
  onChecked: (result: CheckResult | null) => void; // null when a new run starts
  disabled?: boolean; // true = the Run button can't be pressed
  children?: ReactNode;
};

function CodeTerminal({ challenge, onChecked, disabled = false, children }: CodeTerminalProps) {
  const [code, setCode] = useState(challenge.starter);
  const [run, setRun] = useState<CheckResult["run"]>(undefined); // for the console
  const [running, setRunning] = useState(false);

  async function handleRun() {
    setRunning(true);
    onChecked(null); // clear the old verdict while the new run is going
    let result: CheckResult;
    try {
      result = await checkChallenge(challenge, code);
    } catch (err) {
      result = {
        passed: false,
        reason: "Something went wrong while checking your code.",
        run: { ok: false, output: "", error: String(err) },
      };
    }
    setRun(result.run);
    setRunning(false);
    onChecked(result);
  }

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
          onChange={(value) => setCode(value ?? "")}
          onMount={(_editor, monaco) => {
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
        {run?.error && <pre className="console-error">{run.error}</pre>}
      </div>
    </section>
  );
}

export default CodeTerminal;
