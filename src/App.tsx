// src/App.tsx
// Plays Episode 1: a list of steps (scenes and challenges) in order.
import { useEffect, useState } from "react";
import { whenReady } from "./engine/runner";
import ChallengeScreen from "./screens/ChallengeScreen";
import StoryScreen from "./screens/StoryScreen";
import episode1 from "./content/episode1.json";
import type { EpisodeStep } from "./types";
import "./App.css";
import "./styles/comic.css";

// TypeScript reads "type": "scene" in JSON as a plain string, not the exact
// word "scene". So we check the JSON in two parts:
// 1. Build time: every field must match EpisodeStep, except that "type" may be
//    any string. A missing id or a misspelled field fails `npm run build`.
//    (`T extends unknown ? ... : never` applies this to the scene half and the
//    challenge half separately. Plain Omit on a union would keep only the
//    fields both halves share, which is just `id`.)
type Loosen<T> = T extends unknown ? Omit<T, "type"> & { type: string } : never;
type LooseStep = Loosen<EpisodeStep>;
const looseSteps: LooseStep[] = episode1.steps;

// 2. Load time: check that each "type" really is "scene" or "challenge".
//    After this check the cast to EpisodeStep[] is safe.
for (const step of looseSteps) {
  if (step.type !== "scene" && step.type !== "challenge") {
    throw new Error(`Step "${step.id}" has unknown type "${step.type}"`);
  }
}
const steps = looseSteps as EpisodeStep[];

// Only the challenge steps, for the "Challenge X of 4" label.
const challengeSteps = steps.filter((step) => step.type === "challenge");

function App() {
  const [status, setStatus] = useState("Archive loading...");
  const [index, setIndex] = useState(0);

  useEffect(() => {
    whenReady()
      .then(() => setStatus("Archive fragment online"))
      .catch((err) => setStatus("Archive failed to load: " + String(err)));
  }, []);

  const next = () => setIndex(index + 1);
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
  } else {
    // The only other option is a challenge, so `step` has `tests`, `hints`, etc.
    const number = challengeSteps.indexOf(step) + 1;
    screen = (
      <>
        <p className="challenge-count">
          Challenge {number} of {challengeSteps.length}
        </p>
        <ChallengeScreen key={step.id} challenge={step} onNext={next} />
      </>
    );
  }

  return (
    <main className="app">
      <h1 className="app-title">THE LAST COMMIT</h1>
      <p className="status">{status}</p>
      {screen}
    </main>
  );
}

export default App;
