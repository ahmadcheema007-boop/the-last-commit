// src/components/SpeechBubble.tsx 
// A character's dialouge: their name, their words, and a tail pointing at them.
import type { CharacterId } from "../types";

// The name shown at the top of each bubble.
const NAMES: Record<CharacterId, string> = {
    jules: "JULES", 
    noor:  "NOOR", 
    mara:  "MARA", 
    echo:  "ECHO", 
    zero:  "ZERO", 
    warden: "THE LOOP WARDEN",

};

type SpeechBubbleProps = {
  speaker: CharacterId;
  text: string;
  side?: "left" | "right"; // which side the tail points to
};

function SpeechBubble({ speaker, text, side = "left" }: SpeechBubbleProps) {
  return (
    <div className={`bubble bubble-${side} bubble-${speaker}`}>
      <span className="bubble-name">{NAMES[speaker]}</span>
      <p className="bubble-text">{text}</p>
    </div>
  );
}

export default SpeechBubble;
