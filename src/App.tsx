// src/App.tsx
// TEMPORARY test screen for Session 1: proves the Python engine works.
import { useEffect, useState } from "react";
import Editor from "@monaco-editor/react";
import { runPython, whenReady, type RunResult } from "./engine/runner";
import "./App.css";

function App() {
  const [code, setCode] = useState('print("Hello from Kestrel Falls")');
  const [status, setStatus] = useState("Archive loading...");
  const [result, setResult] = useState<RunResult | null>(null);
  const [running, setRunning] = useState(false);

  // When the page opens, wait for Python and update the status line.
  useEffect(() => {
    whenReady()
      .then(() => setStatus("Archive fragment online"))
      .catch((err) => setStatus("Archive failed to load: " + String(err)));
  }, []);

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
    <main style={{ maxWidth: 720, margin: "40px auto", fontFamily: "monospace", textAlign: "left" }}>
      <h1>THE LAST COMMIT</h1>
      <p>{status}</p>

      <Editor
        height="300px"
        language="python"
        theme="vs-dark"
        value={code}
        onChange={(value) => setCode(value ?? "")}
        options={{ fontSize: 16, minimap: { enabled: false } }}
      />

      <button onClick={handleRun} disabled={running}>
        {running ? "Running..." : "Run"}
      </button>

      <pre>{result?.output}</pre>
      {result?.error && <pre style={{ color: "tomato" }}>{result.error}</pre>}
    </main>
  );
}

export default App;