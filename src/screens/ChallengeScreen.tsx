// src/screens/ChallengeScreen.tsx
// One coding challenge: the story and lesson on the left, the editor and output on the right.
import { useState } from "react";
import Editor from "@monaco-editor/react";
import { checkChallenge, type CheckResult } from "../engine/checker";
import type { Challenge } from "../types";

type ChallengeScreenProps = {
  challenge: Challenge;
  onNext: () => void; // called when the player clicks Next after passing
};

function ChallengeScreen({ challenge, onNext }: ChallengeScreenProps) {
  const [code, setCode] = useState(challenge.starter);
  const [check, setCheck] = useState<CheckResult | null>(null);
  const [running, setRunning] = useState(false);

  async function handleRun() {
    setRunning(true);
    setCheck(null);
    try {
      setCheck(await checkChallenge(challenge, code));
    } catch (err) {
      setCheck({
        passed: false,
        reason: "Something went wrong while checking your code.",
        run: { ok: false, output: "", error: String(err) },
      });
    } finally {
      setRunning(false);
    }
  }

  const run = check?.run;

  return (
    <div className="challenge-grid">
      {/* Left column: a comic panel with the story and the lesson */}
      <section className="panel">
        <h2 className="panel-title">{challenge.title}</h2>
        <p className="caption">{challenge.goal}</p>
        <h3 className="lesson-heading">Lesson recap</h3>
        <p className="lesson">{challenge.lesson}</p>
      </section>

      {/* Right column: the Archive terminal */}
      <section className="terminal">
        <div className="terminal-header">ARCHIVE // TERMINAL</div>
        <div className="editor-frame">
          {challenge.setupPreview && (
            <div className="setup-preview">
              <pre>{challenge.setupPreview}</pre>
              <p className="setup-note">
                🔒 Set by the Archive. It will test different values.
              </p>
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

        <button className="run-button" onClick={handleRun} disabled={running}>
          {running ? "Running..." : "Run"}
        </button>

        {check &&
          (check.passed ? (
            <div className="verdict-row">
              <div className="stamp">ACCESS GRANTED</div>
              <button className="run-button next-button" onClick={onNext}>
                Next
              </button>
            </div>
          ) : (
            <div className="fail-caption">{check.reason}</div>
          ))}

        <div className="console">
          <pre>{run?.output}</pre>
          {run?.error && <pre className="console-error">{run.error}</pre>}
        </div>
      </section>
    </div>
  );
}

export default ChallengeScreen;
