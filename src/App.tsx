// src/App.tsx
// Plays Episode 1: a list of steps (scenes and challenges) in order.
import { useCallback, useEffect, useState } from "react";
import { MotionConfig } from "motion/react";
import { updateGameState } from "./engine/gameState";
import { whenReady } from "./engine/runner";
import type { Helper } from "./components/HintPanel";
import BossScreen from "./screens/BossScreen";
import ChallengeScreen from "./screens/ChallengeScreen";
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
  PanelEffect,
  PanelSfx,
  Position,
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
type LoosePanel = Omit<StoryPanel, "captions" | "bubbles" | "sfx" | "effect"> & {
  captions: LooseCaption[];
  bubbles: LooseBubble[];
  sfx: LooseSfx[];
  effect?: string;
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

// Only the challenge steps, for the "Challenge X of 4" label.
const challengeSteps = steps.filter((step) => step.type === "challenge");

function App() {
  const [status, setStatus] = useState("Archive loading...");
  const [index, setIndex] = useState(0);
  const [started, setStarted] = useState(false); // false = show the title screen

  useEffect(() => {
    whenReady()
      .then(() => setStatus("Archive fragment online"))
      .catch((err) => setStatus("Archive failed to load: " + String(err)));
  }, []);

  const next = () => setIndex(index + 1);

  // useCallback keeps this the same function between renders, so TitleScreen's
  // key listener isn't removed and re-added every time the status line changes.
  // START begins a new playthrough, so ECHO's Answer count starts again at 0.
  // (Session 5 Part 3 adds CONTINUE, which will keep it.)
  const startGame = useCallback(() => {
    updateGameState((old) => ({ ...old, echoAnswers: [] }));
    setStarted(true);
  }, []);
  const step: EpisodeStep | undefined = steps[index];

  // Pick the screen for the current step.
  let screen;
  if (step === undefined) {
    // Past the last step: the episode is over.
    screen = (
      <div className="panel complete">
        <h2 className="panel-title">Episode 1 challenges complete</h2>
        <p className="caption">The Archive recognizes you. More of the story is coming.</p>
      </div>
    );
  } else if (step.type === "scene") {
    // TypeScript now knows `step` is a scene, so it has `panels`.
    screen = <StoryScreen key={step.id} scene={step} onDone={next} />;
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
      {!started ? (
        // Before START: only the title screen, no page header.
        <TitleScreen status={status} onStart={startGame} />
      ) : step?.type === "scene" ? (
        // Scenes fill the whole window, so they get no page header either.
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
