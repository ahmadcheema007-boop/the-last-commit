// src/engine/runner.ts
// The game's connection to the Python worker. Sends code, enforces the time limit.
import type { VarInfo } from "../types";

export type RunResult = {
    ok: boolean;
    output: string;
    error?: string;
    timedOut?: boolean;
    vars?: Record<string, VarInfo>; // only filled in when readVars was given and the code ran without errors
};

const TIME_LIMIT_MS = 2000;

let worker: Worker;
let readyPromise: Promise<void>;
let ready = false; // true once Python has loaded in the current worker

// Starts a new worker and records when Python inside it is ready.
function startWorker() {
    ready = false;
    worker = new Worker(new URL("./pythonWorker.ts", import.meta.url), {
        type: "module",
    });

    readyPromise = new Promise((resolve, reject) => {
        const onMessage = (event: MessageEvent) => {
            if (event.data.type === "ready") {
                worker.removeEventListener("message", onMessage);
                ready = true;
                resolve();
            } else if (event.data.type === "load-error") {
                worker.removeEventListener("message", onMessage);
                reject(new Error(event.data.error));
            }
        };
        worker.addEventListener("message", onMessage);
    });
}

startWorker();

// Let the game show "Archive online" when Python has loaded.
export function whenReady(): Promise<void> {
    return readyPromise;
}

// True if Python can run code right now. False while it's loading: at the
// start, and for a few seconds after a time-out restarts the worker.
export function isReady(): boolean {
    return ready;
}

// Runs player code. Ends with a result, or a time-out after 2 seconds.
// readVars: names of variables to read back after the code finishes.
export async function runPython(code: string, readVars: string[] = []): Promise<RunResult> {
    await readyPromise;

    return new Promise((resolve) => {
        // If time runs out: shut the worker down and start a fresh one.
        const timer = setTimeout(() => {
            worker.terminate();
            startWorker();
            resolve({
                ok: false,
                output: "",
                timedOut: true,
                error: "Your code ran for more than 2 seconds. Is there a loop that never ends?",
            });
        }, TIME_LIMIT_MS);

        const onMessage = (event: MessageEvent) => {
            if (event.data.type !== "result") return;
            clearTimeout(timer);
            worker.removeEventListener("message", onMessage);
            resolve({
                ok: event.data.ok,
                output: event.data.output,
                error: event.data.error,
                vars: event.data.vars,
            });

        };

        worker.addEventListener("message", onMessage);
        worker.postMessage({ code, readVars });
    });
}