# THE LAST COMMIT

**An episodic, story-driven web game that teaches programming.** You learn Python by writing
real code to solve a sci-fi mystery, told as a motion comic.

<!-- PLAY LINK: replace "coming soon" with the live Vercel address once it's up, e.g.
**[▶ Play Episode 1](https://the-last-commit.vercel.app)** -->
**Play Episode 1:** coming soon · free, in the browser, no sign-up

<!-- SCREENSHOT: record a short GIF (the title screen, a comic panel, a challenge ending in
ACCESS GRANTED), save it as docs/trailer.gif, then replace this comment with:
![THE LAST COMMIT: title screen, a comic panel and a challenge](docs/trailer.gif) -->

## The story

Kestrel Falls, Alberta, 2089. At 11:59 PM, during a winter storm, the Archive that runs the
town goes dark, and twelve-year-old Noor starts living the same minute over and over. Her
older brother Jules fixes toasters, not code. But the loop around Noor is made of code, and
someone has to rewrite it before midnight.

**Episode 1: The Loop** takes about 25–35 minutes and teaches:

- variables and data types
- `if` / `else` and `and`
- `while` loops, and how to give a loop a way to stop
- `for` loops with `range`, and off-by-one errors
- `break`

There are four coding challenges and a three-phase boss fight. Help comes from ECHO, an AI
fragment with three levels of hints (a nudge, the idea, then the answer), and from Mara, an
Archive engineer who would much rather you worked it out yourself. Your progress is saved in your browser.

## Built with

- **React** and **TypeScript**, set up with **Vite**
- **Pyodide**: real Python (CPython compiled to WebAssembly), running in the browser
- **Monaco Editor**: the code editor from VS Code
- **Motion**: panel slides, the title sequence and comic effects
- **Web Audio API**: every sound effect and all the music, synthesized live in code
- **localStorage** for saving progress: no accounts and no backend
- Deployed on **Vercel**

## How it works

### The whole episode is data

The engine knows nothing about this story. `src/content/episode1.json` lists every step in
order: scenes (comic panels with captions, speech bubbles, sound effects and ambient
effects), challenges (starter code, tests and hints) and the boss fight. The engine reads it
and plays it, so a new episode is a new data file, not new code.
`npm run check:episode` checks an episode against the writing rules and lists any panel
images that are still missing.

### The Python runner

The player's code runs in real Python, not a simulation. Pyodide loads once, in a **Web
Worker** (`src/engine/pythonWorker.ts`), so Python runs on a background thread and the game
never freezes while it works.

- **A fresh start every run.** Each run gets a new, empty Python namespace, so variables from
  one attempt can't leak into the next.
- **A 2-second time limit.** A beginner's first `while` loop often never ends. A worker stuck
  in an endless loop can't be interrupted, so `src/engine/runner.ts` sets a 2-second timer.
  When it runs out, the runner shuts the worker down, starts a fresh one, and tells the
  player their loop never ended. In the story, that's exactly what's happening to Noor.

### The checker

`src/engine/checker.ts` decides whether the code solves the challenge, and if not, says why
in plain words.

- **Several test cases.** A challenge can run the player's code more than once with different
  starting values. The gate in Challenge 2, for example, is tested at midnight and at 11:59
  PM, with Noor awake and asleep, so code that only works for one case doesn't pass.
- **It checks what was printed, and the variables.** The checker compares the output, and
  can also read variables back out of Python (their type and value), so it knows the
  difference between `12` and `"12"`.
- **Required ideas.** A challenge can require a word like `for`. Five `print` lines get the
  reply "Sure, for five. What about five thousand? Use a loop."
- **Friendly errors.** `src/engine/errors.ts` turns Python's tracebacks into plain English
  ("Line 2: a colon (:) is missing at the end"), on the line number the player sees in the
  editor. The real error is one click away, because reading real errors is a skill worth
  learning.

### The synthesized audio

There are no audio files in the game. Every sound is built live from oscillators and filtered
noise with the Web Audio API.

- `src/engine/synth.ts` has the ingredients: tones, noise, volume envelopes and wobbles.
- `src/engine/sounds.ts` turns them into 18 sound effects (the blast door's KRRRANG, the
  glitches, the boss hits...) and two loops (the Archive's hum and the wind).
- `src/engine/music.ts` is a small step sequencer that plays four original synth tracks.
- `src/engine/audio.ts` mixes it all: separate music and effects volumes, a mute switch,
  crossfades between tracks, and a compressor so many sounds at once don't distort.

### Accessibility

The whole game can be played with the keyboard. Ctrl+Enter runs your code. The game follows
your system's reduced-motion setting, panel images have alt text, and results are announced
to screen readers.

## Run it locally

You need [Node.js](https://nodejs.org) 20.19+ or 22.12+, and an internet connection: Pyodide,
the Monaco editor and the fonts load from CDNs.

```bash
git clone https://github.com/ahmadcheema007-boop/the-last-commit.git
cd the-last-commit
npm install
npm run dev
```

Then open the address it prints (usually http://localhost:5173).

| Command | What it does |
|---|---|
| `npm run dev` | Starts the game with live reloading, plus the developer test pages (`/panels`, `/characters`, `/panel-test`) |
| `npm run build` | Type-checks and builds the live site into `dist/` |
| `npm run preview` | Serves the built site, to test it like the live version |
| `npm run check:episode` | Checks `episode1.json` and lists missing panel images |
| `npm run lint` | Runs ESLint |

## Project layout

```
src/
  content/episode1.json   the whole episode, as data
  engine/                 Python runner, checker, friendly errors, save, audio, music
  screens/                title, story, challenge, boss fight, recap
  components/             comic panel, speech bubbles, code terminal, ECHO hints
  styles/comic.css        the comic look and the panel effects
episode1/                 the script and the comic shot list
scripts/check-episode.cjs the episode checker
```

## Credits

Created by Ahmad Nadeem Cheema. The art was generated with Google Gemini and art-directed by
Ahmad. All sound and music is original, synthesized in code. Fonts: Fraunces, Bangers and
JetBrains Mono (SIL Open Font License). Every asset and library is listed with its license in
[CREDITS.md](CREDITS.md).
