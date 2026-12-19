// src/engine/pythonWorker.ts
// Runs on a background thread. Loads Pythin once, then runs player code on request.
import { loadPyodide, version } from "pyodide";
import type { VarInfo } from "../types";

// Start loading Python immediately. The big files come from the CDN,
// and the verdion always matches the installed npm package. 
const pyodideReady = loadPyodide({
    indexURL: `https://cdn.jsdelivr.net/pyodide/v${version}/full/`,
});

// Tell the game when Python is ready (in the story: "Archive fragment online").
pyodideReady
    .then(() => self.postMessage({ type: "ready" }))
    .catch((err) => self.postMessage({ type: "load-error", error: String(err) }));

// A small Python helper that reports one variable's type name and value.
// It lives in its own namespace, so player code (even `type = 5`) can't break it.
const READ_VAR_SOURCE = `
def read_var(namespace, name):
    if name not in namespace:
        return None
    value = namespace[name]
    type_name = type(value).__name__
    if value is None or isinstance(value, (bool, int, float, str)):
        return [type_name, value]
    return [type_name, repr(value)]

read_var
`;
const readVarReady = pyodideReady.then((pyodide) =>
    pyodide.runPython(READ_VAR_SOURCE, { globals: pyodide.toPy({}) }),
);

// Each request: the code to run, plus (optionally) variable names to read back afterwards.
type RunRequest = { code: string; readVars?: string[] };

// Every time the game sends code, run it and send back the result.
self.onmessage = async (event: MessageEvent<RunRequest>) => {
    const pyodide = await pyodideReady;
    const readVar = await readVarReady;
    const { code, readVars = [] } = event.data;
    const lines: string[] = [];

    // Capture everything Python prints.
    pyodide.setStdout({ batched: (line) => lines.push(line) });
    pyodide.setStderr({ batched: (line) => lines.push(line) });

    // A fresh, empty namespace for every run, so variables from
    // one attempt can not leak into the next one.
    const globals = pyodide.toPy({});


    try {
        await pyodide.runPythonAsync(code, { globals });

        // Read back the requested variables from this run's namespace.
        const vars: Record<string, VarInfo> = {};
        for (const name of readVars) {
            const found = readVar(globals, name); // a Python list, or undefined if missing
            if (found === undefined) {
                vars[name] = { found: false };
            } else {
                const [type, value] = found.toJs();
                found.destroy();
                vars[name] = { found: true, type, value: value ?? null };
            }
        }

        self.postMessage({ type: "result", ok: true, output: lines.join("\n"), vars });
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