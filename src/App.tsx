// src/App.tsx
// TEMPORARY: steps through Episode 1's challenges. Story scenes will slot in later.
import { useEffect, useState } from "react";
import { whenReady } from "./engine/runner";
import ChallengeScreen from "./screens/ChallengeScreen";
import episode1 from "./content/episode1.json";
import type { Challenge } from "./types";
import "./App.css";
import "./styles/comic.css";

// The type annotation makes TypeScript check the JSON against the Challenge type at build time.
const challenges: Challenge[] = episode1.challenges;

function App() {
  const [status, setStatus] = useState("Archive loading...");
  const [index, setIndex] = useState(0); // which challenge we're on; equals challenges.length when done

  // When the page opens, wait for Python and update the status line.
  useEffect(() => {
    whenReady()
      .then(() => setStatus("Archive fragment online"))
      .catch((err) => setStatus("Archive failed to load: " + String(err)));
  }, []);

  const challenge = challenges[index]; // undefined once every challenge is done

  return (
    <main className="app">
      <h1 className="app-title">THE LAST COMMIT</h1>
      <p className="status">{status}</p>

      {challenge ? (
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
