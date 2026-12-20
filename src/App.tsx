// src/App.tsx
// TEMPORARY: plays the cold open, then steps through Episode 1's challenges.
// In Step 3.6 this becomes one list of scenes and challenges.
import { useEffect, useState } from "react";
import { whenReady } from "./engine/runner";
import ChallengeScreen from "./screens/ChallengeScreen";
import StoryScreen from "./screens/StoryScreen";
import episode1 from "./content/episode1.json";
import type { Challenge, Scene } from "./types";
import "./App.css";
import "./styles/comic.css";

const challenges: Challenge[] = episode1.challenges;

// A test scene: the cold open from the Episode 1 script.
const COLD_OPEN: Scene = {
  id: "cold-open",
  heading: "INT. SITE ZERO, BENEATH KESTREL FALLS. NIGHT. 2061.",
  panels: [
    { caption: "Kestrel Falls, Alberta. 28 years ago." },
    { caption: "Close on a man's hands at a keyboard. A wedding ring. Ink stains on his fingers." },
    { caption: "Taped to the monitor: a child's crayon drawing, signed in wobbly letters: \"M.\"" },
    { caption: "Containment failure. Core access sealing in ten seconds." },
    { code: "IS ANYONE THERE?" },
    { sfx: "KRRRANG" },
    { caption: "THE LAST COMMIT" },
  ],
};

function App() {
  const [status, setStatus] = useState("Archive loading...");
  const [storyDone, setStoryDone] = useState(false);
  const [index, setIndex] = useState(0);

  useEffect(() => {
    whenReady()
      .then(() => setStatus("Archive fragment online"))
      .catch((err) => setStatus("Archive failed to load: " + String(err)));
  }, []);

  const challenge = challenges[index];

  return (
    <main className="app">
      <h1 className="app-title">THE LAST COMMIT</h1>
      <p className="status">{status}</p>

      {!storyDone ? (
        <StoryScreen scene={COLD_OPEN} onDone={() => setStoryDone(true)} />
      ) : challenge ? (
        <>
          <p className="challenge-count">
            Challenge {index + 1} of {challenges.length}
          </p>
          <ChallengeScreen
            key={challenge.id}
            challenge={challenge}
            onNext={() => setIndex(index + 1)}
          />
        </>
      ) : (
        <div className="panel complete">
          <h2 className="panel-title">Episode 1 challenges complete</h2>
          <p className="caption">The Archive recognizes you. More of the story is coming.</p>
        </div>
      )}
    </main>
  );
}

export default App;