// src/engine/pythonWorker.ts
// Runs on a background thread. Loads Pythin once, then runs player code on request.
import { loadPyodide, version } from "pyodide";

// Start loading Python immediately. The big files come from the CDN,
// and the verdion always matches the installed npm package. 
const pyodideReady = loadPyodide({
    indexURL: `https://cdn.jsdelivr.net/pyodide/v${version}/full/`,
});

// Tell the game when Python is ready (in the story: "Archive fragment online").
pyodideReady
    .then(() => self.postMessage({ type: "ready" }))
    .catch((err) => self.postMessage({ type: "load-error", error: String(err) }));

// Every time the game sends code, run it and send back the result. 
self.onmessage = async (event: MessageEvent<{ code: string }>) => {
    const pyodide = await pyodideReady;
    const lines: string[] = [];

    // Capture everything Python prints.
    pyodide.setStdout({ batched: (line) => lines.push(line) });
    pyodide.setStderr({ batched: (line) => lines.push(line) });

    // A fresh, empty namespace for every run, so variables from
    // one attempt can not leak into the next one.
    const globals = pyodide.toPy({});


    try {
        await pyodide.runPythonAsync(event.data.code, { globals });
        self.postMessage({ type: "result", ok: true, output: lines.join("\n") });
    } catch (err) {
        self.postMessage({
            type: "result",
            ok: false,
            output: lines.join("\n"),
            error: String(err),
        });
    } finally {
        globals.destroy();
    }

};