// src/components/SpeechBubble.tsx 
// A character's dialouge: their name, their words, and a tail pointing at them.
import type { CharacterId, Tail } from "../types";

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
  tail: Tail; // which way the tail points, towards the speaker
};

function SpeechBubble({ speaker, text, tail }: SpeechBubbleProps) {
  return (
    <div className={`bubble tail-${tail} bubble-${speaker}`}>
      <span className="bubble-name">{NAMES[speaker]}</span>
      <p className="bubble-text">{text}</p>
    </div>
  );
}

export default SpeechBubble;
