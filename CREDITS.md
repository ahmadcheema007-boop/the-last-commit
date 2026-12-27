# Credits

Every font, image and sound used in THE LAST COMMIT is listed here with its license.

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