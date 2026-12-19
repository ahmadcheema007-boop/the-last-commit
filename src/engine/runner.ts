// src/engine/runner.ts
// The game's connection to the Python worker. Sends code, enforces the time limit. 

export type RunResult = {
    ok: boolean;
    output: string;
    error?: string;
    timedOut?: boolean;
};

const TIME_LIMIT_MS = 2000;

let worker: Worker;
let readyPromise: Promise<void>;

// Starts a new worker and records when Python inside it is ready. 
function startWorker() {
    worker = new Worker(new URL("./pythonWorker.ts", import.meta.url), {
        type: "module",
    });

    readyPromise = new Promise((resolve, reject) => {
        const onMessage = (event: MessageEvent) => {
            if (event.data.type === "ready") {
                worker.removeEventListener("message", onMessage);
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

// Runs player code. Ends with a result, or a time-out after 2 seconds.
export async function runPython(code: string): Promise<RunResult> {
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
            resolve({ ok: event.data.ok, output: event.data.output, error: event.data.error });

        };

        worker.addEventListener("message", onMessage);
        worker.postMessage({ code });
    });
}