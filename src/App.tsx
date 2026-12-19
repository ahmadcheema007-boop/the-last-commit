// src/App.tsx
// TEMPORARY: shows Challenge 1 hard-coded. Later the episode data will drive this.
import { useEffect, useState } from "react";
import { whenReady } from "./engine/runner";
import ChallengeScreen from "./screens/ChallengeScreen";
import "./App.css";

const CHALLENGE_1_STARTER = `# The Static scrambled Noor's record. Put each value in the right box.
name = 12
age = "Noor"
loop_count = "too many"
`;

function App() {
  const [status, setStatus] = useState("Archive loading...");

  // When the page opens, wait for Python and update the status line.
  useEffect(() => {
    whenReady()
      .then(() => setStatus("Archive fragment online"))
      .catch((err) => setStatus("Archive failed to load: " + String(err)));
  }, []);

  return (
    <main style={{ padding: "24px 16px", fontFamily: "monospace", textAlign: "left" }}>
      <h1>THE LAST COMMIT</h1>
      <p style={{ marginBottom: 24 }}>{status}</p>

      <ChallengeScreen
        title="Restore Noor's record"
        goal="The Static scrambled Noor's identity record. Fix the three variables so the Archive recognizes her again."
        lesson={'Everything in the Archive is stored in variables. A variable is a labeled box: name = "Noor" puts the text Noor in a box called name. Text goes in quotes. Numbers don\'t.'}
        starterCode={CHALLENGE_1_STARTER}
      />
    </main>
  );
}

export default App;
