// src/cutscene/rig/poses.ts
// Named poses. A pose is bone rotations, plus optional IK targets for hands and
// feet, plus how to stack and dress the drawing (what's in front, hand shapes,
// where BOLT is). Adding a pose never needs new drawing code.
import type { BoneName, Pose, Reach } from "./skeleton";

export type HandShape = "relaxed" | "open" | "point" | "grip";

export type StagedPose = Pose & {
  hands: { L: HandShape; R: HandShape };
  legsInFront?: boolean; // crossed legs cover the body
  bolt: { x: number; y: number; turn: number; on?: BoneName }; // on a bone, or on the floor
};

const foot = (x: number, bend: 1 | -1, turn = 0): Reach => ({ x, y: -28, bend, turn });
const FEET = { footL: foot(-46, -1), footR: foot(46, 1) };
const BOLT_ON_FLOOR = { x: 205, y: -117, turn: 0 };

// One forearm crosses in front of BOLT with the hand round his far side. The
// other comes up beside him, with the fingers over the edge of his head. That
// forearm points towards us, so it is drawn short (see `length`).
const HUG_ARMS = {
  handL: { x: 6, y: 34, bend: -1, on: "chest", turn: -100 },
  handR: { x: 76, y: -14, bend: 1, on: "chest", turn: 118 },
} satisfies Record<string, Reach>;
const HUG_LENGTH = { forearmR: 0.62 };

export const POSES = {
  standing: {
    bones: { shoulderL: -2, shoulderR: 2, upperArmL: 9, forearmL: -13, handL: -3, upperArmR: -9, forearmR: 13, handR: 3 },
    reach: FEET,
    hands: { L: "relaxed", R: "relaxed" },
    bolt: BOLT_ON_FLOOR,
  },
  sitting: {
    bones: {
      spine: 1, neck: 2, head: 5,
      thighL: 84, shinL: -166, footL: 40,
      thighR: -84, shinR: 164, footR: -40,
    },
    length: { ...HUG_LENGTH, thighL: 0.76, thighR: 0.76, shinL: 0.98, shinR: 0.98 },
    move: [0, 294],
    reach: HUG_ARMS,
    hands: { L: "grip", R: "grip" },
    legsInFront: true,
    bolt: { x: 0, y: -22, turn: -4, on: "chest" },
  },
  pointing: {
    bones: { spine: -2, chest: -3, neck: 2, head: 4, shoulderR: -8, upperArmR: -84, forearmR: -5, handR: 3 },
    reach: { ...FEET, handL: { x: -66, y: 54, bend: -1, on: "chest", turn: -82 } },
    hands: { L: "grip", R: "point" },
    bolt: { x: -76, y: 6, turn: 7, on: "chest" },
  },
  scared: {
    bones: { hips: -2, spine: -4, chest: -3, neck: 3, head: -7, shoulderL: 9, shoulderR: -9 },
    move: [-4, 10],
    reach: {
      footL: foot(-72, 1, 6),
      footR: foot(66, -1, -6),
      handL: { x: -38, y: -88, bend: -1, on: "chest", turn: 168 },
      handR: { x: 42, y: -80, bend: 1, on: "chest", turn: -166 },
    },
    hands: { L: "open", R: "open" },
    bolt: BOLT_ON_FLOOR,
  },
  hugging: {
    bones: { spine: 2, chest: 3, neck: 3, head: 9, shoulderL: 4, shoulderR: -4 },
    reach: { ...FEET, ...HUG_ARMS },
    length: HUG_LENGTH,
    hands: { L: "grip", R: "grip" },
    bolt: { x: 0, y: -24, turn: -6, on: "chest" },
  },
} satisfies Record<string, StagedPose>;

export type PoseName = keyof typeof POSES;
export const POSE_NAMES = Object.keys(POSES) as PoseName[];
