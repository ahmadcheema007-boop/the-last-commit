// src/screens/ChallengeScreen.tsx
// One coding challenge: the story and lesson on the left, the editor and output on the right.
import { useState } from "react";
import Editor from "@monaco-editor/react";
import { checkChallenge, type CheckResult } from "../engine/checker";
import type { Challenge } from "../types";

type ChallengeScreenProps = {
  challenge: Challenge;
};

function ChallengeScreen({ challenge }: ChallengeScreenProps) {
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
    <div
      style={{
        display: "grid",
        gridTemplateColumns: "repeat(auto-fit, minmax(320px, 1fr))",
        gap: 24,
        textAlign: "left",
      }}
    >
      {/* Left column: the story and the lesson */}
      <section>
        <h2>{challenge.title}</h2>
        <p style={{ marginBottom: 16 }}>{challenge.goal}</p>
        <h3>Lesson recap</h3>
        <p>{challenge.lesson}</p>
      </section>

      {/* Right column: editor, Run button, verdict banner, output console */}
      <section style={{ minWidth: 0 }}>
        <Editor
          height="300px"
          language="python"
          theme="vs-dark"
          value={code}
          onChange={(value) => setCode(value ?? "")}
          options={{ fontSize: 16, minimap: { enabled: false }, automaticLayout: true }}
        />

        <button onClick={handleRun} disabled={running} style={{ margin: "12px 0" }}>
          {running ? "Running..." : "Run"}
        </button>

        {check && (
          <div
            style={{
              padding: "8px 12px",
              marginBottom: 12,
              borderRadius: 4,
              fontWeight: "bold",
              color: "#fff",
              background: check.passed ? "#1f8a3b" : "#b3261e",
            }}
          >
            {check.passed ? "ACCESS GRANTED" : check.reason}
          </div>
        )}

        <div
          style={{
            background: "#111",
            color: "#eee",
            fontFamily: "monospace",
            padding: 12,
            minHeight: 80,
            borderRadius: 4,
          }}
        >
          <pre style={{ margin: 0, whiteSpace: "pre-wrap" }}>{run?.output}</pre>
          {run?.error && (
            <pre style={{ margin: 0, whiteSpace: "pre-wrap", color: "tomato" }}>{run.error}</pre>
          )}
        </div>
      </section>
    </div>
  );
}

export default ChallengeScreen;
