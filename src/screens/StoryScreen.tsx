// src/screens/StoryScreen.tsx
// Plays one scene: reveals its panels one at a time (click, Space or Enter),
// then calls onDone when the player continues past the last panel.
import { useEffect, useRef, useState } from "react";
import Panel from "../components/Panel";
import type { Scene } from "../types";

type StoryScreenProps = {
  scene: Scene;
  onDone: () => void;
};

function StoryScreen({ scene, onDone }: StoryScreenProps) {
  const [shown, setShown] = useState(1); // how many panels are visible
  const latestPanelRef = useRef<HTMLDivElement>(null);
  const finished = shown >= scene.panels.length;

  // Show the next panel, or end the scene if every panel is already showing.
  function advance() {
    if (finished) {
      onDone();
    } else {
      setShown(shown + 1);
    }
  }

  // Let Space and Enter advance the story too.
  // No dependency list: this re-connects after every render,
  // so advance() always sees the latest number of panels shown.
  useEffect(() => {
    function handleKey(event: KeyboardEvent) {
      if (event.key === " " || event.key === "Enter") {
        event.preventDefault(); // stop Space from scrolling the page
        advance();
      }
    }
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  });

  // Scroll so the newest panel is in view.
  useEffect(() => {
    latestPanelRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
  }, [shown]);

  return (
    <div className="story-screen" onClick={advance}>
      {scene.heading && <p className="scene-heading">{scene.heading}</p>}

      {scene.panels.slice(0, shown).map((panel, i) => (
        <div key={i} ref={i === shown - 1 ? latestPanelRef : undefined}>
          <Panel panel={panel} isLatest={i === shown - 1} />
        </div>
      ))}

      <p className="story-hint">
        {finished ? "Click or press Space to continue ▶" : "Click or press Space ▶"}
      </p>
    </div>
  );
}

export default StoryScreen;