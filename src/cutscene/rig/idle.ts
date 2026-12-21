// src/cutscene/rig/idle.ts
// Small movements that keep a character alive while nothing is happening.
// Everything depends only on the time, so the same second always looks the same.
import type { Pose, Rotations } from "./skeleton";

// Blinks come 2 to 5 seconds apart. sin() stands in for random numbers.
const BLINK_LENGTH = 0.17;
const blinkTimes: number[] = [];
let nextBlink = 1.5;
for (let i = 0; nextBlink < 120; i++) {
  blinkTimes.push(nextBlink);
  nextBlink += 3.5 + 1.5 * Math.sin(i * 12.9);
}

export function idleFace(time: number) {
  const t = time % 120; // the blink list covers two minutes, then repeats
  return {
    blinking: blinkTimes.some((start) => t >= start && t < start + BLINK_LENGTH),
    breath: Math.sin(time * 1.7), // -1 breathed out, 1 breathed in
    hairSway: 0.7 * Math.sin(time * 1.3) + 0.3 * Math.sin(time * 2.9),
  };
}

// Adds breathing and a slow weight shift on top of any pose.
export function withIdle(pose: Pose, time: number): Pose {
  const breath = Math.sin(time * 1.7);
  // Only shift the hips if IK is holding both feet; otherwise they would slide.
  const planted = pose.reach?.footL && pose.reach.footR;
  const shift = planted ? Math.sin(time * 0.6) : 0;
  const extra: Rotations = {
    hips: shift * 0.9,
    spine: -shift * 1.3,
    chest: breath * 0.5,
    neck: shift * 0.7,
    head: 1.4 * Math.sin(time * 0.9),
    shoulderL: breath * 1.6,
    shoulderR: -breath * 1.6,
    // These have no effect on a hand that IK is holding in place.
    upperArmL: breath * 0.9,
    upperArmR: -breath * 0.9,
  };
  const bones: Rotations = { ...pose.bones };
  for (const [bone, turn] of Object.entries(extra) as [keyof Rotations, number][]) {
    bones[bone] = (bones[bone] ?? 0) + turn;
  }
  const [x, y] = pose.move ?? [0, 0];
  return { ...pose, bones, move: [x + shift * 7, y + Math.abs(shift) * 1.5] };
}
