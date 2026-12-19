// src/screens/ChallengeScreen.tsx
// One coding challenge: the story and lesson on the left, the editor and output on the right.
import { useState } from "react";
import Editor from "@monaco-editor/react";
import { runPython, type RunResult } from "../engine/runner";

// The information a challenge needs. App (and later episode1.json) supplies these.
type ChallengeScreenProps = {
  title: string;
  goal: string;
  lesson: string;
  starterCode: string;
};

function ChallengeScreen({ title, goal, lesson, starterCode }: ChallengeScreenProps) {
  const [code, setCode] = useState(starterCode);
  const [result, setResult] = useState<RunResult | null>(null);
  const [running, setRunning] = useState(false);

  async function handleRun() {
    setRunning(true);
    setResult(null);
    try {
      setResult(await runPython(code));
    } catch (err) {
      setResult({ ok: false, output: "", error: String(err) });
    } finally {
      setRunning(false);
    }
  }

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
        <h2>{title}</h2>
        <p style={{ marginBottom: 16 }}>{goal}</p>
        <h3>Lesson recap</h3>
        <p>{lesson}</p>
      </section>

      {/* Right column: editor, Run button, output console */}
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
          <pre style={{ margin: 0, whiteSpace: "pre-wrap" }}>{result?.output}</pre>
          {result?.error && (
            <pre style={{ margin: 0, whiteSpace: "pre-wrap", color: "tomato" }}>
              {result.error}
            </pre>
          )}
        </div>
      </section>
    </div>
  );
}

export default ChallengeScreen;
