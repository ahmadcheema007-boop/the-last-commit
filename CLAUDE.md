# THE LAST COMMIT — project guide for Claude Code

## What this is
An episodic, story-driven web game that teaches programming. Players learn Python
by solving real coding challenges woven into a sci-fi mystery set in Kestrel Falls,
Alberta, in 2089. Episode 1 ("The Loop") teaches variables, conditionals and loops.
Visual style: a motion comic (comic panels, halftone dots, ink outlines, red/blue
glitch effects), inspired by Spider-Verse-style animation.

## About me (the developer)
I'm a computer science student building this to learn. I'm still learning the
fundamentals, so treat this as a learning project:
- Work in small steps. One feature or file at a time.
- Before writing code, briefly explain the plan. After writing it, explain what
  each new part does in plain language.
- For core engine files, show me the code and explain it rather than silently
  rewriting it. I want to understand every line.
- Ask before deleting files, adding new dependencies, or changing the architecture.

## Tech stack
- TypeScript + React, set up with Vite
- Motion (formerly Framer Motion) for animation
- Monaco editor via @monaco-editor/react for the code editor
- Pyodide (real Python in the browser), running in a Web Worker
- localStorage for saving progress (no accounts, no backend)
- Deployed on Vercel; every push to `main` deploys automatically

## Project structure
- `src/engine/pythonWorker.ts` — runs Python with Pyodide on a background thread.
  Pyodide's large files load from the jsDelivr CDN using the installed package's version.
- `src/engine/runner.ts` — sends code to the worker; 2-second timeout terminates and
  restarts the worker to catch infinite loops. Exposes `runPython()` and `whenReady()`.
- `src/App.tsx` — currently a TEMPORARY test screen from Session 1.
- Planned: `src/engine/checker.ts`, `src/engine/errors.ts`, `src/engine/progress.ts`,
  `src/screens/*`, `src/components/*`, `src/content/episode1.json`, `src/types.ts`,
  `src/styles/comic.css`.

## Key design decision
The whole episode is data in `src/content/episode1.json` (scenes, panels, challenges,
tests, hints). The engine reads and plays it. New episodes = new data files, not new code.

## Build plan (sessions)
0. Setup — done
1. Python engine (worker, runner, timeout) — done
2. Challenge screen: Monaco editor, Run button, output console, checker
3. Story screen: comic panels, captions, speech bubbles from episode1.json
4. Boss fight: health bar, 3 Sparks, hits, clean-hit CRITICAL, phase restarts
5. ECHO hints (3 tiers, tier-3 tracking), friendly errors, localStorage saving
6. The look: art, halftone and glitch effects, sound and music
7. Playtest, README, trailer, launch

## Rules
- Run `npm run build` before saying a task is done; it must pass with no errors.
- Keep the 2-second timeout and fresh-namespace-per-run behaviour in the engine.
- Never commit secrets or API keys. There is no backend and no API key in this project.
- Only use art, audio and fonts that are original or properly licensed; list each one
  in `CREDITS.md`.
- I make the git commits myself unless I ask you to.