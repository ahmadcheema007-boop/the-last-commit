// src/cutscene/characters/types.ts
// The "controls" every drawn character shares. The lists are real arrays (not
// just types) so the /characters test page can make one button per value.

export const EXPRESSIONS = ["happy", "scared", "determined", "sad", "glitched"] as const;
export const MOUTHS = ["closed", "open", "wide", "O", "E", "MBP"] as const;
export const EYES = ["open", "closed", "left", "right"] as const;

// (typeof LIST)[number] means "any one of the values in LIST".
export type Expression = (typeof EXPRESSIONS)[number];
export type MouthShape = (typeof MOUTHS)[number]; // MBP = lips pressed, for M, B and P sounds
export type EyeState = (typeof EYES)[number]; // left/right = the viewer's left/right

export type CharacterProps = {
  expression?: Expression;
  mouth?: MouthShape;
  eyes?: EyeState;
  headTilt?: number; // degrees; positive leans towards the viewer's right
};
