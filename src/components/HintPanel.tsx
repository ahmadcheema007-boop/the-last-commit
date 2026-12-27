// src/components/HintPanel.tsx
// Help for one challenge or boss phase, from one of two helpers:
//   "echo": the Archive fragment on the cracked tablet. Three tiers, unlocked in
//           order: Nudge, Concept, Answer. The Answer asks first, and is counted
//           (ZERO's message at the end of the episode depends on that count).
//   "mara": before ECHO wakes up, Mara helps instead, with her first two hints
//           only. She never just gives the answer.
import { useEffect, useState } from "react";
import { useReducedMotion } from "motion/react";
import { recordEchoAnswer } from "../engine/gameState";
import { playSound } from "../engine/sounds";
import SpeechBubble from "./SpeechBubble";

export type Helper = "echo" | "mara";

const TIER_NAMES = ["Nudge", "Concept", "Answer"];
const MARA_HINTS = 2; // Mara gives this many hints at most

// Text that types itself out, like a terminal. With reduced motion it appears
// at once. Screen readers get the whole text straight away (the typed copy is
// hidden from them, so they don't hear it letter by letter).
function Typewriter({ text }: { text: string }) {
  const reduceMotion = useReducedMotion();
  const [shown, setShown] = useState(0);
  useEffect(() => {
    if (reduceMotion) return;
    const timer = setInterval(() => {
      setShown((count) => {
        if (count >= text.length) clearInterval(timer);
        return Math.min(count + 2, text.length); // two letters every 20ms
      });
    }, 20);
    return () => clearInterval(timer);
  }, [text, reduceMotion]);

  const visible = reduceMotion ? text : text.slice(0, shown);
  const typing = visible.length < text.length;
  return (
    <>
      <span className="sr-only">{text}</span>
      <span aria-hidden="true">
        {visible}
        {typing && <span className="echo-cursor">▌</span>}
      </span>
    </>
  );
}

type HintPanelProps = {
  helper: Helper;
  hints: string[]; // [nudge, concept, answer]
  challengeId: string; // the Answer is counted once per challenge
  glance?: string; // a line shown whenever ECHO is opened, e.g. Mara glancing over
};

function HintPanel({ helper, hints, challengeId, glance }: HintPanelProps) {
  const [open, setOpen] = useState(false);
  const [unlocked, setUnlocked] = useState(0); // how many tiers are showing
  const [confirming, setConfirming] = useState(false); // "Are you sure?" showing

  if (helper === "mara") {
    const available = Math.min(hints.length, MARA_HINTS);
    return (
      <div className="hint-panel mara-hints">
        {hints.slice(0, unlocked).map((hint, i) => (
          <SpeechBubble key={i} speaker="mara" text={hint} tail="down-left" />
        ))}
        {unlocked < available && (
          <button className="hint-button mara-button" onClick={() => setUnlocked(unlocked + 1)}>
            {unlocked === 0 ? "Ask Mara for a hint" : "Ask Mara again"}
          </button>
        )}
      </div>
    );
  }

  const nextTier = unlocked; // 0 = Nudge, 1 = Concept, 2 = Answer
  const isAnswerNext = nextTier === hints.length - 1;

  function unlockNext() {
    if (isAnswerNext && !confirming) {
      setConfirming(true); // ask first
      return;
    }
    if (isAnswerNext) recordEchoAnswer(challengeId);
    setConfirming(false);
    setUnlocked(unlocked + 1);
  }

  return (
    <div className="hint-panel">
      <button
        className="hint-button echo-button"
        onClick={() => {
          if (!open) playSound("echo"); // only when opening, not closing
          setOpen(!open);
        }}
        aria-expanded={open}
      >
        <span className="echo-ring" aria-hidden="true" />
        {open ? "Close ECHO" : "Ask ECHO"}
      </button>

      {open && (
        <div className="echo-terminal" role="region" aria-label="ECHO">
          <p className="echo-header">ARCHIVE FRAGMENT 7 // ECHO</p>
          {glance && <p className="echo-glance">{glance}</p>}

          {hints.slice(0, unlocked).map((hint, i) => (
            <div key={i} className="echo-tier">
              <span className="echo-tier-name">
                {i + 1}. {TIER_NAMES[i]}
              </span>
              <pre className="echo-text">
                <Typewriter text={hint} />
              </pre>
            </div>
          ))}

          {confirming ? (
            <div className="echo-confirm">
              <p>Are you sure? Mara won't like it.</p>
              <button className="hint-button" onClick={unlockNext}>
                Yes, show the answer
              </button>
              <button className="hint-button" onClick={() => setConfirming(false)}>
                No, I'll keep trying
              </button>
            </div>
          ) : (
            nextTier < hints.length && (
              <button className="hint-button" onClick={unlockNext}>
                Show {nextTier + 1}. {TIER_NAMES[nextTier]}
              </button>
            )
          )}
          {nextTier >= hints.length && <p className="echo-done">That's everything I know.</p>}
        </div>
      )}
    </div>
  );
}

export default HintPanel;
