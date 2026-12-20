// src/components/Panel.tsx
// One comic panel: a character portrait (with a camera shot), plus captions,
// speech, on-screen code and sound effects. Panels animate in with Motion.
import { useState } from "react";
import { motion } from "motion/react";
import type { CharacterId, Shot, StoryPanel } from "../types";
import Caption from "./Caption";
import SpeechBubble from "./SpeechBubble";

// Portraits live in public/assets/characters, named like "jules-scared.jpg".
function portraitPath(speaker: CharacterId, expression: string): string {
  return `/assets/characters/${speaker}-${expression}.jpg`;
}

// Camera shots: how far to zoom into the portrait, and which point to zoom
// towards (roughly the face). These used to be in comic.css; they live here now
// because Motion needs the numbers to animate towards them.
const SHOT_ZOOM: Record<Shot, { scale: number; origin: string }> = {
  medium: { scale: 1, origin: "50% 50%" },
  close: { scale: 1.6, origin: "50% 25%" },
  extreme: { scale: 2.6, origin: "50% 30%" },
};

type PortraitProps = { speaker: CharacterId; expression: string; shot: Shot };

// Shows a portrait, or a labelled placeholder if the image isn't there yet.
// Close and extreme shots slowly push in from normal size over 4 seconds.
function Portrait({ speaker, expression, shot }: PortraitProps) {
  const [failed, setFailed] = useState(false);
  const label = `${speaker} (${expression})`;
  const zoom = SHOT_ZOOM[shot];

  if (failed) {
    return <div className="portrait-placeholder">{label}</div>;
  }
  return (
    <motion.img
      className="portrait"
      src={portraitPath(speaker, expression)}
      alt={label}
      onError={() => setFailed(true)}
      style={{ transformOrigin: zoom.origin }}
      initial={{ scale: 1 }}
      animate={{ scale: zoom.scale }}
      transition={{ duration: 4, ease: "easeOut" }}
    />
  );
}

// A full-panel hero image. If the file isn't there yet, show nothing
// (the panel's words still display normally).
function HeroImage({ src }: { src: string }) {
  const [failed, setFailed] = useState(false);
  if (failed) return null;
  return <img className="hero-image" src={src} alt="" onError={() => setFailed(true)} />;
}

type PanelProps = {
  panel: StoryPanel;
  isLatest: boolean; // only the newest panel keeps glitching
};

function Panel({ panel, isLatest }: PanelProps) {
  const shot = panel.shot ?? "medium";
  const side = panel.side ?? "left";
  const expression = panel.expression ?? "neutral";

  // ECHO and ZERO have no faces (they're code), and hero images replace portraits.
  const showPortrait =
    panel.speaker !== undefined &&
    panel.speaker !== "echo" &&
    panel.speaker !== "zero" &&
    panel.image === undefined;

  // The effect becomes a CSS class (see comic.css). Glitch loops forever, so it
  // is switched off once a newer panel appears. Shake and flash play once anyway.
  const effectClass =
    panel.effect && (panel.effect !== "glitch" || isLatest) ? ` effect-${panel.effect}` : "";

  return (
    <motion.div
      className={`story-panel side-${side}${effectClass}`}
      // Start 60px off towards the panel's own side, invisible; slide in and fade up.
      initial={{ opacity: 0, x: side === "left" ? -60 : 60 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ duration: 0.35, ease: "easeOut" }}
    >
      {panel.image && <HeroImage key={panel.image} src={panel.image} />}

      {showPortrait && panel.speaker && (
        <div className={`portrait-frame shot-${shot}`}>
          <Portrait
            key={`${panel.speaker}-${expression}`}
            speaker={panel.speaker}
            expression={expression}
            shot={shot}
          />
        </div>
      )}

      <div className="panel-words">
        {panel.caption && <Caption text={panel.caption} />}
        {panel.speaker && panel.text && (
          <SpeechBubble speaker={panel.speaker} text={panel.text} side={side} />
        )}
        {panel.code && <pre className="panel-code">{panel.code}</pre>}
        {panel.sfx && (
          <motion.span
            className="sfx"
            // Pop: start small and twisted, spring to full size at the usual -6deg tilt.
            // A low damping lets the spring overshoot a little before settling.
            initial={{ scale: 0.3, rotate: -20 }}
            animate={{ scale: 1, rotate: -6 }}
            transition={{ type: "spring", stiffness: 400, damping: 12 }}
          >
            {panel.sfx}
          </motion.span>
        )}
      </div>
    </motion.div>
  );
}

export default Panel;
