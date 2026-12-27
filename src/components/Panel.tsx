// src/components/Panel.tsx
// One full-width 16:9 comic panel. Three layers, back to front:
//   1. the background: an illustration, a text card, or a "missing image" notice
//   2. the words: captions, speech bubbles and sound effects, placed ON the art
//   3. the effect: glitch, shake or flash (see comic.css)
// plus, between the art and the words, the ambient effects: snow, lamp light,
// alarms... drawn over the art (or over the "missing image" notice).
import { useState, type ReactNode } from "react";
import { motion } from "motion/react";
import { useGameState } from "../engine/gameState";
import { panelImagePath } from "../engine/panelImage";
import type { PanelAmbient, PanelCard, Position, StoryPanel } from "../types";
import Caption from "./Caption";
import SpeechBubble from "./SpeechBubble";

// ---------- Layer 1: the background ----------

// The ambient effects: one see-through layer per effect, drawn and animated
// entirely by CSS (the classes in comic.css). Hidden from screen readers:
// they're decoration.
function Ambient({ effects }: { effects: PanelAmbient[] | undefined }) {
  if (!effects?.length) return null;
  return (
    <div className="ambient-layer" aria-hidden="true">
      {effects.map((effect) => (
        <div key={effect} className={`ambient ambient-${effect}`} />
      ))}
    </div>
  );
}

type ArtProps = { panel: StoryPanel; image: string; glitching: boolean };

// The illustration, with a slow camera push-in. If the file doesn't exist yet,
// the browser fires onError and we show a labelled placeholder instead.
function Art({ panel, image, glitching }: ArtProps) {
  const [missing, setMissing] = useState(false);
  const src = panelImagePath(image);

  if (missing) {
    return (
      <div className="panel-missing">
        <p className="panel-missing-id">{panel.id}</p>
        <p className="panel-missing-file">Missing: public{src}</p>
        <p className="panel-missing-shot">{panel.description}</p>
        <Ambient effects={panel.ambient} />
      </div>
    );
  }
  return (
    <motion.div
      className="panel-art"
      initial={{ scale: 1 }}
      animate={{ scale: 1.08 }}
      transition={{ duration: 8, ease: "easeOut" }}
    >
      <img src={src} alt={panel.description ?? ""} onError={() => setMissing(true)} />
      {/* Glitch only: a red copy and a cyan copy of the art. Added together they
          make the normal colours, so sliding them apart gives colour fringes. */}
      {glitching && (
        <div className="panel-ghosts" aria-hidden="true">
          <div className="ghost ghost-red" style={{ backgroundImage: `url("${src}")` }} />
          <div className="ghost ghost-cyan" style={{ backgroundImage: `url("${src}")` }} />
        </div>
      )}
      <Ambient effects={panel.ambient} />
    </motion.div>
  );
}

// A full-panel title card, used instead of an illustration.
function TextCard({ card }: { card: PanelCard }) {
  return (
    <div className="panel-card">
      <h2 className="panel-card-title">{card.title}</h2>
      {card.subtitle && <p className="panel-card-subtitle">{card.subtitle}</p>}
    </div>
  );
}

// ---------- Layer 2: the words ----------

// One thing placed on the art, whatever kind it is.
type PlacedItem = { position: Position; content: ReactNode };

// Everything on the panel as one list, in reading order.
// echoAnswers: how many ECHO Answers the player opened, for bubbles whose words
// depend on it (ZERO's message at the end).
function listWords(panel: StoryPanel, echoAnswers: number): PlacedItem[] {
  return [
    ...panel.captions.map(({ text, position, style }) => ({
      position,
      content: <Caption text={text} style={style} />,
    })),
    ...panel.bubbles.map(({ speaker, text, position, tail, ifEchoAnswers }) => ({
      position,
      content: (
        <SpeechBubble
          speaker={speaker}
          text={ifEchoAnswers && echoAnswers >= ifEchoAnswers.atLeast ? ifEchoAnswers.text : text}
          tail={tail}
        />
      ),
    })),
    ...panel.sfx.map(({ text, position }) => ({ position, content: <Sfx text={text} /> })),
  ];
}

// A sound effect. Pop: start small and twisted, spring to full size at a -6deg
// tilt. A low damping lets the spring overshoot a little before settling.
function Sfx({ text }: { text: string }) {
  return (
    <motion.span
      className="sfx"
      initial={{ scale: 0.3, rotate: -20 }}
      animate={{ scale: 1, rotate: -6 }}
      transition={{ type: "spring", stiffness: 400, damping: 12 }}
    >
      {text}
    </motion.span>
  );
}

const COLUMNS = ["left", "center", "right"];

// All the words in one band of the panel ("top", "middle" or "bottom").
// Comics are read left to right, then down. So an item stays on the current line
// only if it's further right than the item before it; otherwise it starts a new
// line. That keeps a conversation in the order it was written, whichever side
// each speaker is on.
function Band({ name, items }: { name: string; items: PlacedItem[] }) {
  let line = 1;
  let previousColumn = -1;
  const placed = [];
  for (const { position, content } of items) {
    const [band, side] = position.split("-"); // "top-left" -> "top", "left"
    if (band !== name) continue;
    const column = COLUMNS.indexOf(side);
    if (column <= previousColumn) line += 1;
    previousColumn = column;
    placed.push(
      <div key={placed.length} className={`word word-${side}`} style={{ gridRow: line }}>
        {content}
      </div>,
    );
  }
  return <div className={`panel-band band-${name}`}>{placed}</div>;
}

// ---------- The panel ----------

// The comic-style slide. Going forwards (1), the new panel comes in from the
// right while the old one leaves to the left. Going back (-1) is the mirror image.
const SLIDE = {
  enter: (direction: 1 | -1) => ({ x: `${direction * 100}%` }),
  center: { x: 0 },
  exit: (direction: 1 | -1) => ({ x: `${direction * -100}%` }),
};

type PanelProps = {
  panel: StoryPanel;
  direction: 1 | -1; // which way the story is moving: 1 = forwards, -1 = back
};

function Panel({ panel, direction }: PanelProps) {
  const echoAnswers = useGameState().echoAnswers.length;
  const words = listWords(panel, echoAnswers);

  // The effect becomes a CSS class (see comic.css).
  const effectClass = panel.effect ? ` effect-${panel.effect}` : "";

  return (
    <motion.div
      className={`story-panel${effectClass}`}
      custom={direction} // passed to the enter and exit functions above
      variants={SLIDE}
      initial="enter"
      animate="center"
      exit="exit"
      transition={{ duration: 0.3, ease: "easeInOut" }}
    >
      {panel.card && <TextCard card={panel.card} />}
      {panel.image && (
        <Art panel={panel} image={panel.image} glitching={panel.effect === "glitch"} />
      )}

      <div className="panel-words">
        <Band name="top" items={words} />
        <Band name="middle" items={words} />
        <Band name="bottom" items={words} />
      </div>
    </motion.div>
  );
}

export default Panel;
