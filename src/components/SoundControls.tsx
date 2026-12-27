// src/components/SoundControls.tsx
// The sound buttons pinned to the bottom-left corner on every screen: a mute
// button, and a ▴ button that opens the music and effects volume sliders.
import { useState } from "react";
import {
  playSfx,
  setEffectsVolume,
  setMuted,
  setMusicVolume,
  useSoundSettings,
  type SoundRecipe,
} from "../engine/audio";

// A short beep, played when the player lets go of the effects slider so they
// can hear the new volume. A sine wave at 880 Hz (the note A) that fades out.
const testBeep: SoundRecipe = (ctx, out, at) => {
  const tone = ctx.createOscillator();
  const level = ctx.createGain();
  tone.frequency.value = 880;
  level.gain.setValueAtTime(0.25, at);
  level.gain.exponentialRampToValueAtTime(0.001, at + 0.15);
  tone.connect(level).connect(out);
  tone.start(at);
  tone.stop(at + 0.16);
};

// A speaker drawn in SVG, with sound waves or, when muted, a cross.
function SpeakerIcon({ muted }: { muted: boolean }) {
  return (
    <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
      <path d="M3 9h4l5-4v14l-5-4H3z" fill="currentColor" />
      {muted ? (
        <path d="M16 9l5 6M21 9l-5 6" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
      ) : (
        <path
          d="M15.5 8.5a5 5 0 0 1 0 7M18.5 5.5a9 9 0 0 1 0 13"
          stroke="currentColor"
          strokeWidth="2"
          fill="none"
          strokeLinecap="round"
        />
      )}
    </svg>
  );
}

function SoundControls() {
  const { muted, music, effects } = useSoundSettings();
  const [open, setOpen] = useState(false); // the volume sliders are showing

  return (
    // Key presses in here stay in here. Without this, Space on the mute button
    // or the arrow keys on a slider would also turn the story's page or skip
    // the title sequence (those screens listen for keys on the whole window).
    <div className="sound-controls" onKeyDown={(event) => event.stopPropagation()}>
      {open && (
        <div id="sound-panel" className="sound-panel">
          {/* The sliders go 0-100 for the player; the engine wants 0-1. */}
          <label>
            Music
            <input
              type="range"
              min={0}
              max={100}
              step={5}
              value={Math.round(music * 100)}
              onChange={(event) => setMusicVolume(Number(event.target.value) / 100)}
            />
          </label>
          <label>
            Effects
            <input
              type="range"
              min={0}
              max={100}
              step={5}
              value={Math.round(effects * 100)}
              onChange={(event) => setEffectsVolume(Number(event.target.value) / 100)}
              onPointerUp={() => playSfx(testBeep)}
              onKeyUp={() => playSfx(testBeep)}
            />
          </label>
        </div>
      )}
      <div className="sound-buttons">
        <button
          className="sound-button"
          onClick={() => setMuted(!muted)}
          aria-pressed={muted}
          aria-label="Mute sound"
          title={muted ? "Sound off" : "Sound on"}
        >
          <SpeakerIcon muted={muted} />
        </button>
        <button
          className="sound-button sound-more"
          onClick={() => setOpen(!open)}
          aria-expanded={open}
          aria-controls="sound-panel"
          aria-label="Volume settings"
          title="Volume"
        >
          {open ? "▾" : "▴"}
        </button>
      </div>
    </div>
  );
}

export default SoundControls;
