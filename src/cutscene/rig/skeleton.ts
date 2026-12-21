// src/cutscene/rig/skeleton.ts
// The skeleton every character shares: bones, poses, and the maths that turns
// a pose into joint positions. No drawing happens here.
//
// Directions: x goes right, y goes DOWN, and the floor is y = 0. Rotations are
// in degrees, clockwise. An arm or leg bone at 0 hangs straight down.
// L and R always mean the VIEWER's left and right.
import type { Point } from "../characters/shapes";

export const BONES = [
  "hips", "spine", "chest", "neck", "head",
  "shoulderL", "upperArmL", "forearmL", "handL",
  "shoulderR", "upperArmR", "forearmR", "handR",
  "thighL", "shinL", "footL",
  "thighR", "shinR", "footR",
] as const;
export type BoneName = (typeof BONES)[number];

// A bone hangs off its parent. `at` is its pivot, measured from the parent's
// pivot while nothing is rotated. Parents must come before children in BONES.
type Bone = { parent: BoneName | null; at: Point };
export type Skeleton = Record<BoneName, Bone>;

// The measurements that make one character taller or broader than another.
export type Proportions = {
  hipHeight: number;
  waist: number; // hips to spine pivot
  belly: number; // spine to chest pivot
  ribs: number; // chest pivot to base of neck
  neck: number;
  shoulderHalf: number; // middle of the body to a shoulder
  hipHalf: number;
  upperArm: number;
  forearm: number;
  thigh: number;
  shin: number;
};

export function makeSkeleton(p: Proportions): Skeleton {
  const collarbone = p.shoulderHalf * 0.28; // where the shoulder bone starts
  const side = (s: 1 | -1): Record<"shoulder" | "upperArm" | "thigh", Point> => ({
    shoulder: [s * collarbone, -p.ribs * 0.86],
    upperArm: [s * (p.shoulderHalf - collarbone), p.ribs * 0.05],
    thigh: [s * p.hipHalf, 12],
  });
  const [l, r] = [side(-1), side(1)];
  return {
    hips: { parent: null, at: [0, -p.hipHeight] },
    spine: { parent: "hips", at: [0, -p.waist] },
    chest: { parent: "spine", at: [0, -p.belly] },
    neck: { parent: "chest", at: [0, -p.ribs] },
    head: { parent: "neck", at: [0, -p.neck] },
    shoulderL: { parent: "chest", at: l.shoulder },
    upperArmL: { parent: "shoulderL", at: l.upperArm },
    forearmL: { parent: "upperArmL", at: [0, p.upperArm] },
    handL: { parent: "forearmL", at: [0, p.forearm] },
    shoulderR: { parent: "chest", at: r.shoulder },
    upperArmR: { parent: "shoulderR", at: r.upperArm },
    forearmR: { parent: "upperArmR", at: [0, p.upperArm] },
    handR: { parent: "forearmR", at: [0, p.forearm] },
    thighL: { parent: "hips", at: l.thigh },
    shinL: { parent: "thighL", at: [0, p.thigh] },
    footL: { parent: "shinL", at: [0, p.shin] },
    thighR: { parent: "hips", at: r.thigh },
    shinR: { parent: "thighR", at: [0, p.thigh] },
    footR: { parent: "shinR", at: [0, p.shin] },
  };
}

// ---------- Poses ----------
// The four limbs IK can place: [upper bone, lower bone, the hand or foot].
export const LIMBS = {
  handL: ["upperArmL", "forearmL", "handL"],
  handR: ["upperArmR", "forearmR", "handR"],
  footL: ["thighL", "shinL", "footL"],
  footR: ["thighR", "shinR", "footR"],
} as const satisfies Record<string, readonly [BoneName, BoneName, BoneName]>;
export type LimbName = keyof typeof LIMBS;
export const LIMB_NAMES = Object.keys(LIMBS) as LimbName[];

// "Put this wrist or ankle here."
export type Reach = {
  x: number;
  y: number;
  bend: 1 | -1; // which way the elbow or knee pokes: 1 = viewer's right for a hanging limb
  on?: BoneName; // measure from this bone, so the hand follows it; otherwise from the floor
  turn?: number; // fixed angle for the hand or foot; otherwise it follows the limb
};

export type Rotations = Partial<Record<BoneName, number>>;

export type Pose = {
  bones: Rotations; // bones left out stay at 0
  move?: Point; // shifts the whole body, e.g. down to sit
  reach?: Partial<Record<LimbName, Reach>>;
  // Drawn length of a bone (1 = full). Below 1 it looks as if it points
  // towards or away from the viewer. This is called foreshortening.
  length?: Partial<Record<BoneName, number>>;
};

export type Joint = { x: number; y: number; angle: number };
export type Joints = Record<BoneName, Joint>;

// SVG transform that moves a part's own (0, 0) onto a joint and turns it.
export const place = ({ x, y, angle }: Joint) => `translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${angle.toFixed(2)})`;

const toRadians = (degrees: number) => (degrees * Math.PI) / 180;

// Turns a point measured from a joint into a point in the scene, and back.
export function toScene(joint: Joint, [x, y]: Point): Point {
  const [c, s] = [Math.cos(toRadians(joint.angle)), Math.sin(toRadians(joint.angle))];
  return [joint.x + x * c - y * s, joint.y + x * s + y * c];
}
export function fromScene(joint: Joint, [x, y]: Point): Point {
  const [c, s] = [Math.cos(toRadians(joint.angle)), Math.sin(toRadians(joint.angle))];
  const [dx, dy] = [x - joint.x, y - joint.y];
  return [dx * c + dy * s, -dx * s + dy * c];
}

// Forward kinematics: start at the hips and work outwards. Each bone adds its
// own rotation to its parent's, so turning the chest carries the arms along.
function placeBones(skeleton: Skeleton, pose: Pose, rotations: Rotations): Joints {
  const joints = {} as Joints;
  const [moveX, moveY] = pose.move ?? [0, 0];
  for (const name of BONES) {
    const { parent, at } = skeleton[name];
    const turn = rotations[name] ?? 0;
    if (parent === null) {
      joints[name] = { x: at[0] + moveX, y: at[1] + moveY, angle: turn };
    } else {
      const length = pose.length?.[parent] ?? 1;
      const [x, y] = toScene(joints[parent], [at[0] * length, at[1] * length]);
      joints[name] = { x, y, angle: joints[parent].angle + turn };
    }
  }
  return joints;
}

// Two-bone IK. We know the start, the target and both bone lengths: three sides
// of a triangle. The law of cosines gives its corner, the elbow or knee.
export function twoBoneIK(start: Point, target: Point, upper: number, lower: number, bend: 1 | -1) {
  const [dx, dy] = [target[0] - start[0], target[1] - start[1]];
  const wanted = Math.hypot(dx, dy) || 0.001;
  // Too far or too close? Reach as near as the bones allow.
  const reach = Math.min(Math.max(wanted, Math.abs(upper - lower) + 1), upper + lower - 0.5);
  const [ux, uy] = [dx / wanted, dy / wanted];
  const along = (upper ** 2 - lower ** 2 + reach ** 2) / (2 * reach);
  const out = Math.sqrt(Math.max(0, upper ** 2 - along ** 2)) * bend;
  const corner: Point = [start[0] + ux * along + uy * out, start[1] + uy * along - ux * out];
  const end: Point = [start[0] + ux * reach, start[1] + uy * reach];
  // The angle of a line, where 0 is straight down (to match our bones).
  const angle = (a: Point, b: Point) => (Math.atan2(a[0] - b[0], b[1] - a[1]) * 180) / Math.PI;
  return { upperAngle: angle(start, corner), lowerAngle: angle(corner, end) };
}

const between = (angle: number) => ((((angle + 180) % 360) + 360) % 360) - 180; // keep within -180..180

// The whole job: pose in, joint positions out. `manual` rotations (from the
// test page sliders) win over everything else.
export function solvePose(skeleton: Skeleton, pose: Pose, manual: Rotations = {}) {
  const rotations: Rotations = { ...pose.bones, ...manual };
  const joints = placeBones(skeleton, pose, rotations);

  for (const limb of LIMB_NAMES) {
    const reach = pose.reach?.[limb];
    if (!reach) continue;
    const [upper, lower, end] = LIMBS[limb];
    const base = reach.on ? joints[reach.on] : null;
    const target: Point = base ? toScene(base, [reach.x, reach.y]) : [reach.x, reach.y];
    const boneLength = (bone: BoneName, child: BoneName) => Math.hypot(...skeleton[child].at) * (pose.length?.[bone] ?? 1);
    const { upperAngle, lowerAngle } = twoBoneIK(
      [joints[upper].x, joints[upper].y], target, boneLength(upper, lower), boneLength(lower, end), reach.bend,
    );
    // IK gives angles in the scene; a bone stores its angle relative to its parent.
    rotations[upper] = between(upperAngle - joints[skeleton[upper].parent!].angle);
    rotations[lower] = between(lowerAngle - upperAngle);
    if (reach.turn !== undefined) rotations[end] = between(reach.turn + (base?.angle ?? 0) - lowerAngle);
  }

  Object.assign(rotations, manual);
  return { rotations, joints: placeBones(skeleton, pose, rotations) };
}
