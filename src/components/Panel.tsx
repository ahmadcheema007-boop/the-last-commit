// src/components/Panel.tsx
// One comic panel: a character portrait (with a camera shot), plus captions,
// speech, on-screen code and sound effects.
import { useState } from "react";
import type { CharacterId, StoryPanel } from "../types";
import Caption from "./Caption";
import SpeechBubble from "./SpeechBubble";

// Portraits live in public/assets/characters, named like "jules-scared.jpg".
function portraitPath(speaker: CharacterId, expression: string): string {
  return `/assets/characters/${speaker}-${expression}.jpg`;
}

// Shows a portrait, or a labelled placeholder if the image isn't there yet.
function Portrait({ speaker, expression }: { speaker: CharacterId; expression: string }) {
  const [failed, setFailed] = useState(false);
  const label = `${speaker} (${expression})`;

  if (failed) {
    return <div className="portrait-placeholder">{label}</div>;
  }
  return (
    <img
      className="portrait"
      src={portraitPath(speaker, expression)}
      alt={label}
      onError={() => setFailed(true)}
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
};

function Panel({ panel }: PanelProps) {
  const shot = panel.shot ?? "medium";
  const side = panel.side ?? "left";
  const expression = panel.expression ?? "neutral";

  // ECHO and ZERO have no faces (they're code), and hero images replace portraits.
  const showPortrait =
    panel.speaker !== undefined &&
    panel.speaker !== "echo" &&
    panel.speaker !== "zero" &&
    panel.image === undefined;

  return (
    <div className={`story-panel side-${side}`}>
      {panel.image && <HeroImage key={panel.image} src={panel.image} />}

      {showPortrait && panel.speaker && (
        <div className={`portrait-frame shot-${shot}`}>
          <Portrait key={`${panel.speaker}-${expression}`} speaker={panel.speaker} expression={expression} />
        </div>
      )}

      <div className="panel-words">
        {panel.caption && <Caption text={panel.caption} />}
        {panel.speaker && panel.text && (
          <SpeechBubble speaker={panel.speaker} text={panel.text} side={side} />
        )}
        {panel.code && <pre className="panel-code">{panel.code}</pre>}
        {panel.sfx && <span className="sfx">{panel.sfx}</span>}
      </div>
    </div>
  );
}

export default Panel;