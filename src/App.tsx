// src/App.tsx
// Plays Episode 1: a list of steps (scenes, challenges, a boss) in order, then
// the recap screen. Progress is saved after every finished step.
import { useCallback, useEffect, useState } from "react";
import { MotionConfig } from "motion/react";
import { loader } from "@monaco-editor/react";
import { panelImagePath, preloadImage } from "./engine/panelImage";
import { getGameState, resetGameState, updateGameState, useGameState } from "./engine/gameState";
import { whenReady } from "./engine/runner";
import { unlockAudio } from "./engine/audio";
import type { MusicName } from "./engine/music";
import {
  BACKGROUND_LOOPS,
  SILENCE,
  playSoundState,
  soundAfter,
  type SoundCue,
  type SoundState,
} from "./engine/sounds";
import LoadingScreen from "./components/LoadingScreen";
import SoundControls from "./components/SoundControls";
import type { Helper } from "./components/HintPanel";
import BeginScreen from "./screens/BeginScreen";
import BossScreen from "./screens/BossScreen";
import ChallengeScreen from "./screens/ChallengeScreen";
import RecapScreen from "./screens/RecapScreen";
import StoryScreen from "./screens/StoryScreen";
import TitleScreen from "./screens/TitleScreen";
import episode1 from "./content/episode1.json";
import type {
  Boss,
  BossPhase,
  CaptionStyle,
  CharacterId,
  Challenge,
  ChallengeTest,
  EpisodeStep,
  PanelBubble,
  PanelCaption,
  PanelCard,
  PanelAmbient,
  PanelEffect,
  PanelSfx,
  Position,
  Recap,
  RecapAbility,
  Scene,
  StoryPanel,
  Tail,
} from "./types";
import "./App.css";
import "./styles/comic.css";

// ---------- Checking episode1.json ----------
// TypeScript reads JSON values like "scene" or "noor" as plain strings, not the
// exact words our types allow. So the JSON is checked in three parts.

// 1. Build time, shapes: the same as our real types, except the fields that
//    must be exact words are loosened to `string`. Everything else (ids, text,
//    tests, hints...) is checked by `npm run build`.
type LooseCaption = Omit<PanelCaption, "position" | "style"> & { position: string; style?: string };
type LooseBubble = Omit<PanelBubble, "speaker" | "position" | "tail"> & {
  speaker: string;
  position: string;
  tail: string;
};
type LooseSfx = Omit<PanelSfx, "position"> & { position: string };
type LoosePanel = Omit<StoryPanel, "captions" | "bubbles" | "sfx" | "effect" | "sound" | "music" | "ambient"> & {
  captions: LooseCaption[];
  bubbles: LooseBubble[];
  sfx: LooseSfx[];
  effect?: string;
  sound?: string[];
  music?: string;
  ambient?: string[];
};
type LooseScene = Omit<Scene, "panels"> & { type: string; panels: LoosePanel[] };
type LooseChallenge = Challenge & { type: string };
type LooseBoss = Boss & { type: string };
type LooseStep = LooseScene | LooseChallenge | LooseBoss;
const looseSteps: LooseStep[] = episode1.steps;

// 2. Build time, misspelled field names. TypeScript doesn't flag unknown fields
//    in imported JSON, so we collect every field name the JSON uses and make
//    sure each one exists in our types. A typo like "captoins" fails the build
//    with: Type '"captoins"' does not satisfy the constraint 'never'.
type KeysOf<T> = T extends unknown ? keyof T : never; // all keys of every union member
type JsonStep = (typeof episode1.steps)[number];
type JsonPanel = NonNullable<JsonStep["panels"]>[number];
type JsonPhase = NonNullable<JsonStep["phases"]>[number];
type JsonTest = NonNullable<JsonStep["tests"] | JsonPhase["tests"]>[number];
// The type parameter is only there to be checked, never used, hence the comment.
// eslint-disable-next-line @typescript-eslint/no-unused-vars
function noUnknownFields<_Unknown extends never>() {}
noUnknownFields<Exclude<KeysOf<JsonStep>, KeysOf<EpisodeStep>>>();
noUnknownFields<Exclude<KeysOf<JsonPanel>, keyof StoryPanel>>();
noUnknownFields<Exclude<KeysOf<JsonPanel["captions"][number]>, keyof PanelCaption>>();
noUnknownFields<Exclude<KeysOf<JsonPanel["bubbles"][number]>, keyof PanelBubble>>();
noUnknownFields<
  Exclude<
    KeysOf<NonNullable<Extract<JsonPanel["bubbles"][number], { ifEchoAnswers: object }>["ifEchoAnswers"]>>,
    keyof NonNullable<PanelBubble["ifEchoAnswers"]>
  >
>();
noUnknownFields<Exclude<KeysOf<JsonPanel["sfx"][number]>, keyof PanelSfx>>();
noUnknownFields<Exclude<KeysOf<Extract<JsonPanel, { card: object }>["card"]>, keyof PanelCard>>();
noUnknownFields<Exclude<KeysOf<JsonPhase>, keyof BossPhase>>();
noUnknownFields<Exclude<KeysOf<JsonTest>, keyof ChallengeTest>>();
noUnknownFields<Exclude<keyof typeof episode1.recap, keyof Recap>>();
noUnknownFields<Exclude<KeysOf<(typeof episode1.recap.abilities)[number]>, keyof RecapAbility>>();

// The recap screen's words. (Plain text only, so no load-time checks needed.)
const recap: Recap = episode1.recap;

// 3. Load time, exact words. These tables list the allowed values.
//    `satisfies Record<CharacterId, true>` means: if a character is added to
//    types.ts but not here (or the other way round), the build fails.
const SPEAKERS = {
  jules: true, noor: true, mara: true, echo: true, zero: true, warden: true,
} satisfies Record<CharacterId, true>;
const POSITIONS = {
  "top-left": true, "top-center": true, "top-right": true,
  "middle-left": true, "middle-right": true,
  "bottom-left": true, "bottom-center": true, "bottom-right": true,
} satisfies Record<Position, true>;
const CAPTION_STYLES = { code: true } satisfies Record<CaptionStyle, true>;
const TAILS = { "down-left": true, down: true, "down-right": true } satisfies Record<Tail, true>;
const EFFECTS = { glitch: true, shake: true, flash: true } satisfies Record<PanelEffect, true>;
const AMBIENTS = {
  snow: true, "lamp-flicker": true, alarm: true, blackout: true, scanner: true, aurora: true, dust: true,
} satisfies Record<PanelAmbient, true>;
// Every sound name in src/engine/sounds.ts: one-shots, loops, and loop stops.
const SOUND_CUES = {
  keys: true, tick: true, chime: true, glitch: true, krrrang: true, skrrzzzt: true,
  compile: true, critical: true, break: true, "spark-lost": true, "bolt-beep": true,
  "bolt-blink": true, scanner: true, "ice-crack": true, "access-granted": true,
  echo: true, blackout: true, storm: true,
  hum: true, wind: true, "stop-hum": true, "stop-wind": true,
} satisfies Record<SoundCue, true>;
// Every track in src/engine/music.ts, plus "none" for silence.
const MUSIC_CUES = {
  shop: true, loop: true, boss: true, midnight: true, none: true,
} satisfies Record<MusicName | "none", true>;

// Throws a clear error if `value` is set but isn't one of the allowed words.
function checkWord(value: string | undefined, allowed: object, field: string, where: string) {
  if (value !== undefined && !Object.hasOwn(allowed, value)) {
    throw new Error(
      `episode1.json, ${where}: unknown ${field} "${value}". ` +
        `Allowed: ${Object.keys(allowed).join(", ")}`,
    );
  }
}

for (const step of looseSteps) {
  if (step.type === "scene" && "panels" in step) {
    for (const panel of step.panels) {
      const where = `scene "${step.id}" panel "${panel.id}"`;
      if ((panel.image === undefined) === (panel.card === undefined)) {
        throw new Error(`episode1.json, ${where}: needs either an image or a card (not both)`);
      }
      checkWord(panel.effect, EFFECTS, "effect", where);
      for (const cue of panel.sound ?? []) {
        checkWord(cue, SOUND_CUES, "sound", where);
      }
      checkWord(panel.music, MUSIC_CUES, "music", where);
      for (const ambient of panel.ambient ?? []) {
        checkWord(ambient, AMBIENTS, "ambient effect", where);
      }
      for (const words of [...panel.captions, ...panel.bubbles, ...panel.sfx]) {
        checkWord(words.position, POSITIONS, "position", where);
      }
      for (const caption of panel.captions) {
        checkWord(caption.style, CAPTION_STYLES, "caption style", where);
      }
      for (const bubble of panel.bubbles) {
        checkWord(bubble.speaker, SPEAKERS, "speaker", where);
        checkWord(bubble.tail, TAILS, "tail", where);
      }
    }
  } else if (step.type === "boss" && "phases" in step) {
    if (step.phases.length === 0) {
      throw new Error(`episode1.json: boss "${step.id}" has no phases`);
    }
  } else if (!(step.type === "challenge" && "tests" in step)) {
    throw new Error(`episode1.json: step "${step.id}" has unknown or wrong type "${step.type}"`);
  }
}
// Every exact word has now been checked, so this cast is safe.
const steps = looseSteps as EpisodeStep[];

// ECHO helps in every step after the scene where it wakes up (scene 4).
// Before that (and if no scene unlocks it), Mara gives the hints.
const echoWakes = steps.findIndex((step) => step.type === "scene" && step.unlocksEcho);
function helperFor(stepIndex: number): Helper {
  return echoWakes !== -1 && stepIndex > echoWakes ? "echo" : "mara";
}

// The loops (hum, wind) and music playing when each step begins. Both carry on
// from scene to scene, through the challenges and the boss, until a panel
// changes them, so each step starts with whatever the panels before it left.
const soundAtStep: SoundState[] = [];
{
  let state = SILENCE;
  for (const step of steps) {
    soundAtStep.push(state);
    if (step.type === "scene") state = soundAfter(state, step.panels);
  }
}

// Only the challenge steps, for the "Challenge X of 4" label.
const challengeSteps = steps.filter((step) => step.type === "challenge");

// How many boss phases the episode has, for "Clean hits: 2 of 3" on the recap.
const bossPhases = steps.reduce((sum, step) => sum + (step.type === "boss" ? step.phases.length : 0), 0);

// The images a step shows first: a scene's first two panels, or the boss's
// portrait. Loaded early, so they're there the moment the step starts.
function firstImages(step: EpisodeStep | undefined): string[] {
  if (step?.type === "scene") {
    return step.panels.slice(0, 2).flatMap((panel) => (panel.image ? [panelImagePath(panel.image)] : []));
  }
  if (step?.type === "boss") return [step.portrait];
  return [];
}

// Is Python ready to run the player's code?
type Archive = "loading" | "ready" | "failed";

function App() {
  const [status, setStatus] = useState("Archive loading...");
  const [archive, setArchive] = useState<Archive>("loading");
  const [index, setIndex] = useState(0);
  const [begun, setBegun] = useState(false); // false = show "CLICK TO BEGIN"
  const [started, setStarted] = useState(false); // false = show the title screen

  useEffect(() => {
    whenReady()
      .then(() => {
        setStatus("Archive fragment online");
        setArchive("ready");
      })
      .catch((err) => {
        setStatus("Archive failed to load: " + String(err));
        setArchive("failed");
      });
    // The title screen's town picture, so it's ready behind CLICK TO BEGIN.
    preloadImage("/assets/heroes/town.jpg");
  }, []);

  // Load this step's first images and the next step's early. (This step's
  // matter too: CONTINUE can start anywhere.)
  useEffect(() => {
    for (const path of [...firstImages(steps[index]), ...firstImages(steps[index + 1])]) {
      preloadImage(path);
    }
  }, [index]);

  // The loops and music. A scene sets its own, panel by panel (the hum stops at
  // the blackout), so this handles everything else:
  //   title screen: the shop theme (heard once CLICK TO BEGIN turns sound on)
  //   challenges: whatever was playing, with the loops in the background
  //   boss fight: the boss track, loops in the background
  //   recap: the midnight theme, no loops
  useEffect(() => {
    const step = steps[index];
    if (!started) playSoundState({ loops: [], music: "shop" });
    else if (step === undefined) playSoundState({ loops: [], music: "midnight" });
    else if (step.type === "challenge") playSoundState(soundAtStep[index], BACKGROUND_LOOPS);
    else if (step.type === "boss") playSoundState({ ...soundAtStep[index], music: "boss" }, BACKGROUND_LOOPS);
  }, [started, index]);

  // A save exists once the player has finished the first step.
  const hasSave = useGameState().step > 0;

  // A step is finished: save where to pick up, then show the next one.
  const next = () => {
    const after = index + 1;
    updateGameState((old) => ({ ...old, step: after }));
    setIndex(after);
  };

  // CLICK TO BEGIN: the click turns the sound on (browser rule), so the title
  // screen that appears next plays its intro with the shop theme.
  const begin = useCallback(() => {
    unlockAudio();
    setBegun(true);
    // Start downloading the code editor now, during the intro and the story,
    // so the first challenge opens without waiting for it.
    loader.init().catch(() => {}); // if it fails, the editor tries again when it appears
  }, []);

  // useCallback keeps these the same functions between renders, so TitleScreen's
  // key listener isn't removed and re-added every time the status line changes.
  // CONTINUE: pick up at the saved step, keeping everything else (ECHO count too).
  // Math.min guards against a save from a longer version of the episode.
  // Both start the sound: the click on START/CONTINUE is what lets the browser play it.
  const continueGame = useCallback(() => {
    unlockAudio();
    setIndex(Math.min(getGameState().step, steps.length));
    setStarted(true);
  }, []);

  // NEW GAME (after "Start over?"), START with no save, and Play again:
  // wipe the save and start from the first step.
  const newGame = useCallback(() => {
    unlockAudio();
    resetGameState();
    setIndex(0);
    setStarted(true);
  }, []);
  const step: EpisodeStep | undefined = steps[index];

  // Pick the screen for the current step.
  let screen;
  if ((step?.type === "challenge" || step?.type === "boss") && archive !== "ready") {
    // Code needs Python. Until it has loaded: "Reconnecting to the Archive...".
    screen = <LoadingScreen failed={archive === "failed"} />;
  } else if (step === undefined) {
    // Past the last step (the end card): what the player learned.
    screen = <RecapScreen recap={recap} bossPhases={bossPhases} onPlayAgain={newGame} />;
  } else if (step.type === "scene") {
    // TypeScript now knows `step` is a scene, so it has `panels`.
    screen = <StoryScreen key={step.id} scene={step} soundAtStart={soundAtStep[index]} onDone={next} />;
  } else if (step.type === "boss") {
    screen = <BossScreen key={step.id} boss={step} helper={helperFor(index)} onDone={next} />;
  } else {
    // The only other option is a challenge, so `step` has `tests`, `hints`, etc.
    const number = challengeSteps.indexOf(step) + 1;
    screen = (
      <>
        <p className="challenge-count">
          Challenge {number} of {challengeSteps.length}
        </p>
        <ChallengeScreen key={step.id} challenge={step} helper={helperFor(index)} onNext={next} />
      </>
    );
  }

  // reducedMotion="user": if the player's system asks for reduced motion,
  // Motion skips movement and zoom animations (fades still play).
  return (
    <MotionConfig reducedMotion="user">
      {/* The mute button and volume sliders, on every screen. */}
      <SoundControls />
      {!begun ? (
        <BeginScreen onBegin={begin} />
      ) : !started ? (
        // Before START: only the title screen, no page header.
        <TitleScreen status={status} hasSave={hasSave} onContinue={continueGame} onNewGame={newGame} />
      ) : step === undefined || step.type === "scene" ? (
        // Scenes and the recap fill the whole window, so they get no page header either.
        screen
      ) : step?.type === "boss" ? (
        // The boss fight has its own header (the Warden and its health bar).
        <main className="app">{screen}</main>
      ) : (
        <main className="app">
          <h1 className="app-title">THE LAST COMMIT</h1>
          <p className="status">{status}</p>
          {screen}
        </main>
      )}
    </MotionConfig>
  );
}

export default App;
