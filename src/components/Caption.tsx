// src/components/Caption.tsx
// A yellow narration box, like the captions in a comic book. With style="code" it
// becomes a green-on-black screen, for code and typed messages.
import type { CaptionStyle } from "../types"; 

type CaptionProps = {
  text: string;
  style?: CaptionStyle;
};

function Caption({ text, style }: CaptionProps) {
  if (style === "code") return <pre className="panel-code">{text}</pre>;
  return <div className="story-caption">{text}</div>;
}

export default Caption;
