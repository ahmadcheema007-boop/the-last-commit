// src/screens/PanelTestPage.tsx
// TEMPORARY test page at /panel-test: plays three made-up panels through the real
// StoryScreen, to check the panel engine. The game never loads this file.
import { useState } from "react";
import { MotionConfig } from "motion/react";
import StoryScreen from "./StoryScreen";
import type { Scene } from "../types";
import "../App.css";
import "../styles/comic.css";

const TEST_SCENE: Scene = {
  id: "panel-test",
  heading: "PANEL TEST: 1. ILLUSTRATION, 2. MISSING IMAGE, 3. TEXT CARD",
  panels: [
    {
      id: "TEST-1",
      image: "/assets/heroes/bolt.jpg",
      description: "BOLT sits on the shop floor with his headlight on.",
      captions: [{ text: "Now. 11:52 PM.", position: "top-left" }],
      bubbles: [
        { speaker: "noor", text: "BOLT's light won't blink. Can you code it?", position: "top-right", tail: "down-right" },
        { speaker: "jules", text: "I fix toasters, Noor. I don't code.", position: "bottom-right", tail: "down-left" },
      ],
      sfx: [{ text: "KRRRANG", position: "middle-right" }],
      effect: "glitch",
    },
    {
      id: "TEST-2",
      image: "TEST-2.jpg", // this file doesn't exist, on purpose
      description: "Wide shot: Mara bursts through the shop door, scanner glowing amber.",
      captions: [{ text: "The door bangs open.", position: "top-left" }],
      bubbles: [
        { speaker: "mara", text: "Don't touch her.", position: "bottom-right", tail: "down" },
      ],
      sfx: [],
      effect: "shake",
    },
    {
      id: "TEST-3",
      card: { title: "THE LAST COMMIT", subtitle: "Episode 1: The Loop" },
      captions: [],
      bubbles: [],
      sfx: [],
      effect: "flash",
    },
  ],
};

function PanelTestPage() {
  // Changing the key makes React start the scene again from panel 1.
  const [round, setRound] = useState(0);
  return (
    <MotionConfig reducedMotion="user">
      <main className="app">
        <StoryScreen key={round} scene={TEST_SCENE} onDone={() => setRound(round + 1)} />
      </main>
    </MotionConfig>
  );
}

export default PanelTestPage;
