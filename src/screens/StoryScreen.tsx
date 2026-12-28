// src/screens/StoryScreen.tsx
// Plays one scene, one comic panel on screen at a time. Click, Space, Enter or
// Right arrow shows the next panel; Left arrow or Back shows the previous one.
// Calls onDone when the player continues past the last panel.
import { useEffect, useRef, useState } from "react";
import { AnimatePresence } from "motion/react";
import Panel from "../components/Panel";
import { panelImagePath, preloadImage } from "../engine/panelImage";
import { playPanelSounds, playSoundState, soundAfter, type SoundState } from "../engine/sounds";
import type { Scene } from "../types";

type StoryScreenProps = {
  scene: Scene;
  // The loops and music already playing when the scene starts. Leave it out
  // (the boss's title card does) to leave them alone.
  soundAtStart?: SoundState;
  onDone: () => void;
};

function StoryScreen({ scene, soundAtStart, onDone }: StoryScreenProps) {
  const [index, setIndex] = useState(0); // which panel is on screen
  const [direction, setDirection] = useState<1 | -1>(1); // 1 = forwards, -1 = back
  const screenRef = useRef<HTMLDivElement>(null);
  const panel = scene.panels[index];
  const isLast = index >= scene.panels.length - 1;

  function goForward() {
    if (isLast) {
      onDone();
    } else {
      setDirection(1);
      setIndex(index + 1);
    }
  }

  function goBack() {
    if (index === 0) return;
    setDirection(-1);
    setIndex(index - 1);
  }

  // Keyboard controls. No dependency list: this re-connects after every render,
  // so goForward() and goBack() always see the latest panel number.
  useEffect(() => {
    function handleKey(event: KeyboardEvent) {
      if (event.repeat) return; // holding a key down must not race through the story
      if (event.key === "ArrowLeft") {
        goBack();
      } else if (event.key === "ArrowRight") {
        goForward();
      } else if (event.key === " " || event.key === "Enter") {
        // If a button was reached with Tab, let the key press that button.
        if (event.target instanceof HTMLButtonElement) return;
        event.preventDefault(); // stop Space from scrolling the page
        goForward();
      }
    }
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  });

  // When the panel changes: play its sounds, and set the loops and music to
  // what they should be at this panel. They're worked out from the scene's
  // first panel up to this one, so going Back undoes a "stop-hum" too.
  useEffect(() => {
    if (soundAtStart) playSoundState(soundAfter(soundAtStart, scene.panels.slice(0, index + 1)));
    playPanelSounds(scene.panels[index].sound);
  }, [index, scene, soundAtStart]);

  // When the panel changes: go back to the top (phones can scroll), and load the
  // next two images early so they're ready before they slide in, even if the
  // player clicks quickly.
  useEffect(() => {
    screenRef.current?.scrollTo(0, 0);
    for (const next of scene.panels.slice(index + 1, index + 3)) {
      if (next.image) preloadImage(panelImagePath(next.image));
    }
  }, [index, scene]);

  // Clicking a button normally gives it keyboard focus, and then Space would
  // press it again. This stops that for the mouse; Tab still works.
  const keepFocus = (event: React.MouseEvent) => event.preventDefault();

  return (
    <div className="story-screen" ref={screenRef}>
      <div className="story-frame">
        {/* Scenes that carry straight on from the last one have no heading:
            then there's no empty line above the panel either. */}
        {scene.heading && <p className="scene-heading">{scene.heading}</p>}

        <div className="story-stage" onClick={goForward}>
          {/* AnimatePresence keeps the old panel around until it has slid out.
              `custom` tells that old panel which way to leave. */}
          <AnimatePresence custom={direction}>
            <Panel key={panel.id} panel={panel} direction={direction} />
          </AnimatePresence>
        </div>

        <div className="story-controls">
          <button className="story-back" onMouseDown={keepFocus} onClick={goBack} disabled={index === 0}>
            ◀ Back
          </button>
          <span className="story-counter">
            {index + 1} / {scene.panels.length}
          </span>
          <button className="story-hint" onMouseDown={keepFocus} onClick={goForward}>
            {isLast ? (
              "Continue ▶"
            ) : (
              <>
                {/* comic.css shows one of these: "Tap" on touchscreens, the
                    mouse and keyboard words everywhere else. */}
                <span className="hint-mouse">Click or press Space ▶</span>
                <span className="hint-touch">Tap ▶</span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}

export default StoryScreen;
