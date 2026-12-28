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
Engine (`src/engine/`):
- `pythonWorker.ts` — runs Python with Pyodide on a background thread.
  Pyodide's large files load from the jsDelivr CDN using the installed package's version.
- `runner.ts` — sends code to the worker; 2-second timeout terminates and
  restarts the worker to catch infinite loops. Exposes `runPython()` and `whenReady()`.
- `checker.ts` — decides whether the player's code solves a challenge, and says why not.
- `errors.ts` — turns Python errors into plain English with the editor's line numbers.
- `gameState.ts` — the save: a small store in localStorage (step, code, boss stats,
  ECHO answers), with `useGameState()` for React.
- `panelImage.ts` — turns a panel's `image` field into the file path.
- `audio.ts` — the sound engine (Web Audio API): unlock on first click, effects bus,
  loop bus, music bus with crossfades, mute/volume settings saved under their own
  localStorage key (so NEW GAME doesn't reset them).
- `synth.ts` — shared sound ingredients: tones, filtered noise, envelopes, wobbles.
- `sounds.ts` — every synthesized sound effect, the hum and wind loops, and the
  panel-by-panel sound state (`soundAfter`, `playSoundState`).
- `music.ts` — a step sequencer and the four synth tracks: shop, loop, boss, midnight.

Screens and components:
- `src/App.tsx` — plays the episode: checks episode1.json, picks the screen for each
  step, saves progress, and sets the loops and music for non-scene steps.
- `src/screens/` — `BeginScreen` (CLICK TO BEGIN, unlocks audio), `TitleScreen`
  (TV intro, START / CONTINUE / NEW GAME), `StoryScreen`, `ChallengeScreen`,
  `BossScreen`, `RecapScreen`. Test pages, not part of the game, only under
  `npm run dev` (left out of the build): `PanelsPage` (/panels), `PanelTestPage`
  (/panel-test), `CharactersPage` (/characters).
- `src/components/` — `Panel` (art, words, effects, ambient overlay), `Caption`,
  `SpeechBubble`, `CodeTerminal` (Monaco + Run + console), `HintPanel` (ECHO / Mara),
  `SoundControls` (mute and volume, bottom-left on every screen), `LoadingScreen`
  ("Reconnecting to the Archive..." while Pyodide loads, or a retry if it fails),
  `SmallScreenNote` ("best played on a computer", phones and small windows only).
- `src/cutscene/` — SVG character rigs (skeleton, poses, Noor); only used by the
  /characters test page so far.

Data, styles and tools:
- `src/content/episode1.json` — the whole episode. Panels can have optional
  `effect`, `sound` (one-shots, `hum`/`wind`, `stop-…`), `music` (track or `none`)
  and `ambient` (snow, lamp-flicker, alarm, blackout, scanner, aurora, dust).
- `src/types.ts` — the shapes of the episode data and engine results.
- `src/styles/comic.css` — the comic look, effects, ambient effects, reduced motion.
- `scripts/check-episode.cjs` — `npm run check:episode`: writing rules, allowed words,
  loop/music order, missing images.
- `episode1/` — the script and the comic shot list (image prompts for every panel).

## Key design decision
The whole episode is data in `src/content/episode1.json` (scenes, panels, challenges,
tests, hints). The engine reads and plays it. New episodes = new data files, not new code.

## Build plan (sessions)
0. Setup — done
1. Python engine (worker, runner, timeout) — done
2. Challenge screen: Monaco editor, Run button, output console, checker — done
3. Story screen: comic panels, captions, speech bubbles from episode1.json — done
4. Boss fight: health bar, 3 Sparks, hits, clean-hit CRITICAL, phase restarts — done
5. ECHO hints (3 tiers, tier-3 tracking), friendly errors, localStorage saving — done
6. The look: synthesized sound effects and music, CLICK TO BEGIN screen, ambient
   panel effects, CREDITS.md audio section — done
7. Playtest, polish (loading screen, keyboard and accessibility, smoother effects,
   phone note), launch files (README, CREDITS, share tags, dev pages left out of
   the build) — done. The trailer and the launch itself are the developer's.

Still to do after Session 7:
- Add the 28 missing panel images (made with Gemini) to `public/assets/panels/`
  (`npm run check:episode` counts the ones still missing).
- Then adjust any ambient effect positions to match the new art: the lamp glows
  (`.ambient-lamp-flicker`) and the snow mask (`.ambient-snow`) in comic.css are
  placed for P04's lamps and window, so P05, P06 and P11 may need their own positions.

## Rules
- Run `npm run build` before saying a task is done; it must pass with no errors.
- Keep the 2-second timeout and fresh-namespace-per-run behaviour in the engine.
- Never commit secrets or API keys. There is no backend and no API key in this project.
- Only use art, audio and fonts that are original or properly licensed; list each one
  in `CREDITS.md`.
- I make the git commits myself unless I ask you to.