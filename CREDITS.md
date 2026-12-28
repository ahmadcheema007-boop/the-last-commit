# Credits

Every font, image, sound and library used in THE LAST COMMIT is listed here with its license.

## Fonts

| Font | Used for | Designer | License | Source |
|---|---|---|---|---|
| Fraunces | Main title, challenge and scene titles | Undercase Type | SIL Open Font License 1.1 | [Google Fonts](https://fonts.google.com/specimen/Fraunces) |
| Bangers | Sound effects, ACCESS GRANTED stamp, speech bubble names | Vernon Adams | SIL Open Font License 1.1 | [Google Fonts](https://fonts.google.com/specimen/Bangers) |
| JetBrains Mono | Body text, code editor, output console | JetBrains | SIL Open Font License 1.1 | [Google Fonts](https://fonts.google.com/specimen/JetBrains+Mono) · [GitHub](https://github.com/JetBrains/JetBrainsMono) |

All three fonts load at runtime from Google Fonts (`fonts.googleapis.com`) via a `<link>` in
`index.html`. They are not bundled in this repository.
License text: https://openfontlicense.org

## Art

| Asset | Files | Made with |
|---|---|---|
| Character portraits (14) | `public/assets/characters/` | Generated with Google Gemini, art-directed by Ahmad Cheema |
| Hero illustrations (4) | `public/assets/heroes/` | Generated with Google Gemini, art-directed by Ahmad Cheema |
| Comic panels (28) | `public/assets/panels/` | Generated with Google Gemini, art-directed by Ahmad Cheema, from the shot list in `episode1/comic-shot-list.md` |
| Tab icon | `public/favicon.svg` | Original, drawn in SVG for this project |
| Comic effects | `src/styles/comic.css` | Original: halftone dots, ink outlines, glitch, snow, aurora and the other panel effects are drawn in CSS for this project |
| Character rigs | `src/cutscene/` | Original SVG drawings for this project |

The link-preview image (shown when the game's link is shared) is the hero illustration
`public/assets/heroes/town.jpg`.

## Audio

All sound effects and music in THE LAST COMMIT are synthesized in code with the browser's
Web Audio API, live while the game runs. They are original to this project. There are no audio
files, samples or sound libraries, so there is nothing to license.

| Audio | What it is | Made in |
|---|---|---|
| Sound effects (18) | Keyboard clicks, clock tick, midnight chime, glitch noise, KRRRANG (blast door), SKRRZZZT (the Warden), COMPILE / CRITICAL / BREAK hits, Spark lost, BOLT beep and blinks, scanner sweep, ice cracking, ACCESS GRANTED, ECHO opening, blackout, storm gust | `src/engine/sounds.ts` |
| Ambient loops (2) | The Archive hum, the chinook wind | `src/engine/sounds.ts` |
| Music (4 tracks) | `shop` (dark ambient), `loop` (tense pulse), `boss` (driving), `midnight` (warm, resolving): original chord progressions and melodies played by a step sequencer | `src/engine/music.ts` |

The shared building blocks (oscillators, filtered noise, volume envelopes) are in
`src/engine/synth.ts`, and the mixer and volume settings are in `src/engine/audio.ts`.

## Libraries in the game

These are part of the game the player downloads. Versions are the ones in `package-lock.json`
at launch, or the version loaded from the CDN.

| Library | Used for | License | Source |
|---|---|---|---|
| React and React DOM 19 | The screens and components | MIT | [react.dev](https://react.dev) |
| Motion 15 (formerly Framer Motion) | Panel slides, the title sequence, comic pop-ins | MIT | [motion.dev](https://motion.dev) |
| Pyodide 314.0.8 | Real Python in the browser, in a Web Worker | Mozilla Public License 2.0 | [pyodide.org](https://pyodide.org) |
| CPython 3.14 (inside Pyodide) | The Python language itself | Python Software Foundation License | [python.org](https://docs.python.org/3/license.html) |
| Monaco Editor 0.55 | The code editor (the editor from VS Code) | MIT | [GitHub](https://github.com/microsoft/monaco-editor) |
| @monaco-editor/react 4.7 | Puts Monaco in a React component and loads it | MIT | [GitHub](https://github.com/suren-atoyan/monaco-react) |

Pyodide's large files (Python compiled to WebAssembly and its standard library) and the Monaco
Editor load at runtime from the [jsDelivr](https://www.jsdelivr.com) CDN. They are not bundled
in this repository. Pyodide is used unmodified, so the MPL 2.0 only asks that its license and
source stay available, which they are at the links above.

## Tools used to build it

Not part of the game the player downloads.

| Tool | License |
|---|---|
| Vite and @vitejs/plugin-react | MIT |
| TypeScript | Apache License 2.0 |
| ESLint, typescript-eslint, eslint-plugin-react-hooks, eslint-plugin-react-refresh | MIT |
