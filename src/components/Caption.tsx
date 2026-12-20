// src/components/Caption.tsx
// A yellow narration box, like the captions in a comic book. 

type CaptionProps = {
    text: string;
};

function Caption({ text }: CaptionProps) {
    return <div className="story-caption">{text}</div>;
}

export default Caption;