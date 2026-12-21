// src/cutscene/characters/Noor.tsx
// Noor, 12: full body, drawn on the shared skeleton. Returns a <g>, not an
// <svg>, so a scene can put several characters into one picture. Her feet
// stand on y = 0 and she is centred on x = 0.
//
// First the pose is solved into joint positions, then each part is drawn at
// its joint. Later shapes cover earlier ones, so the order at the bottom of
// this file decides what is in front.
import { useId } from "react";
import { idleFace, withIdle } from "../rig/idle";
import { Hand, Limb } from "../rig/Limb";
import type { StagedPose } from "../rig/poses";
import { fromScene, place, solvePose, toScene, type Joint, type Joints, type Rotations } from "../rig/skeleton";
import { Bolt } from "./Bolt";
import { Inked } from "./Inked";
import {
  CUFF, NOOR_SKELETON, SIZE, SKIN, SKIN_SHADE, SOCKS, SOCKS_SHADE, STAR, SWEATER, SWEATER_SHADE, TROUSERS, TROUSERS_SHADE,
} from "./noorDesign";
import { NoorHair } from "./NoorHair";
import { NoorBrows, NoorFace } from "./NoorHead";
import { blob, hatching, INK, ribbon, RIM, stroke, type Point } from "./shapes";
import type { CharacterProps } from "./types";

const HEAD_SCALE = 0.92;
const BOLT_SCALE = 0.72;

// ---------- Sweater ----------
// The outline is worked out from the bones each time, so the cloth stretches
// and bends with her. Points are measured from the chest bone.
function sweaterShape(joints: Joints, breath: number) {
  const chest = joints.chest;
  const from = (joint: Joint, point: Point) => fromScene(chest, toScene(joint, point));
  const side = (s: 1 | -1): Point[] => {
    const arm = fromScene(chest, [joints[s === 1 ? "upperArmR" : "upperArmL"].x, joints[s === 1 ? "upperArmR" : "upperArmL"].y]);
    return [
      [s * 34, -128],
      [arm[0] + s * 8, arm[1] - 24],
      [s * (84 + breath * 1.5), -48],
      from(joints.spine, [s * (76 + breath), 2]),
      from(joints.hips, [s * 80, 24]),
    ];
  };
  const [left, right] = [side(-1), side(1)];
  const hem = from(joints.hips, [0, 36]);
  // The shadow edge: down the right-hand side of her chest and tummy.
  const shadowEdge: Point[] = [[30, -134], [44, -84], [34, -30], from(joints.spine, [40, 10]), from(joints.hips, [24, 44])];
  return {
    outline: blob([...left, hem, ...[...right].reverse()]),
    shadow: blob([...shadowEdge, from(joints.hips, [130, 44]), [130, -60], [110, -140]]),
    rim: blob([...right.slice(1), ...right.slice(1).reverse().map(([x, y]): Point => [x - 6, y])]),
    hem: [from(joints.hips, [-74, 24]), from(joints.hips, [-36, 33]), hem, from(joints.hips, [36, 33]), from(joints.hips, [74, 24])],
  };
}

// Ribbed knitting: short ink lines across a cuff, collar or hem.
function ribs(line: Point[], half: number, perPart: number): string {
  let d = "";
  for (let i = 1; i < line.length; i++) {
    const [[ax, ay], [bx, by]] = [line[i - 1], line[i]];
    const length = Math.hypot(bx - ax, by - ay) || 1;
    const [sx, sy] = [(-(by - ay) / length) * half, ((bx - ax) / length) * half];
    for (let j = 0; j < perPart; j++) {
      const t = (j + 0.5) / perPart;
      const [x, y] = [ax + (bx - ax) * t, ay + (by - ay) * t];
      d += stroke([x - sx, y - sy], [x + sx, y + sy], 1, 1.8);
    }
  }
  return d;
}

const COLLAR: Point[] = [[-42, -134], [-27, -116], [0, -108], [27, -116], [42, -134]];

// A small five-pointed star for her pyjama trousers.
function star(x: number, y: number, size: number): string {
  const points = Array.from({ length: 10 }, (_, i) => {
    const r = i % 2 ? size * 0.42 : size;
    const angle = (i * Math.PI) / 5 - Math.PI / 2;
    return `${(x + Math.cos(angle) * r).toFixed(1)},${(y + Math.sin(angle) * r).toFixed(1)}`;
  });
  return `M${points.join("L")}Z`;
}
// Kept above y = 115, so they stay on the leg when a sitting pose shortens it.
const THIGH_STARS = star(-14, 50, 7) + star(12, 80, 5) + star(-6, 110, 6);
const SHIN_STARS = star(8, 38, 6) + star(-9, 84, 5) + star(6, 126, 6);

type NoorProps = Omit<CharacterProps, "headTilt"> & {
  pose: StagedPose;
  bones?: Rotations; // fixes single bones by hand; wins over the pose
  time?: number; // seconds of idle movement; leave out to hold still
  boltLit?: boolean;
};

export function Noor({ pose, bones, time, expression = "happy", mouth = "closed", eyes = "open", boltLit = true }: NoorProps) {
  // SVG ids must be unique on the page. useId gives each Noor her own prefix;
  // the replace() removes characters that would break url(#...).
  const id = "noor" + useId().replace(/[^a-zA-Z0-9]/g, "");
  const idle = time === undefined ? { blinking: false, breath: 0, hairSway: 0 } : idleFace(time);
  const { joints } = solvePose(NOOR_SKELETON, time === undefined ? pose : withIdle(pose, time), bones);
  const glitched = expression === "glitched";
  const dots = `${id}-dots`;
  const length = (bone: keyof Joints) => pose.length?.[bone] ?? 1;

  // The head artwork has its own drawing board; its neck point is (300, 412).
  const headPlace = `${place(joints.head)} scale(${HEAD_SCALE}) translate(-300 -412)`;
  const boltJoint: Joint = { x: pose.bolt.x, y: pose.bolt.y, angle: pose.bolt.turn };
  if (pose.bolt.on) {
    const holder = joints[pose.bolt.on];
    [boltJoint.x, boltJoint.y] = toScene(holder, [pose.bolt.x, pose.bolt.y]);
    boltJoint.angle += holder.angle;
  }

  const arm = (s: "L" | "R") => {
    const [upper, fore, hand] = [joints[`upperArm${s}`], joints[`forearm${s}`], joints[`hand${s}`]];
    const reach = SIZE.forearm * length(`forearm${s}`);
    const cuff: Point[] = [[-19, reach - 14], [0, reach - 11], [19, reach - 14]];
    return (
      <g>
        <Hand joint={hand} side={s === "L" ? 1 : -1} shape={pose.hands[s]} skin={SKIN} shade={SKIN_SHADE} />
        <Limb
          joints={[upper, fore]} fill={SWEATER} shade={SWEATER_SHADE} dots={dots} pattern={`${id}-knit`}
          segments={[
            { length: SIZE.upperArm * length(`upperArm${s}`), widths: [27, 31, 31, 29, 27] },
            { length: reach - 8, widths: [27, 29, 27, 23, 20] },
          ]}
          details={[
            <path key="fold" d={stroke([-20, 100], [4, 116], 4, 3) + stroke([22, 96], [2, 122], -4, 2.6)} fill={INK} />,
            <path key="fold" d={stroke([-22, 14], [6, 22], 4, 2.6) + stroke([20, 30], [0, 34], 3, 2.2)} fill={INK} />,
          ]}
        />
        {/* Ribbed cuff */}
        <g transform={place(fore)}>
          <path d={ribbon(cuff, [11, 12, 11])} fill={INK} stroke={INK} strokeWidth={5} />
          <path d={ribbon(cuff, [11, 12, 11])} fill={CUFF} />
          <path d={ribs(cuff, 10, 4)} fill={INK} />
        </g>
      </g>
    );
  };

  const leg = (s: "L" | "R") => {
    const [thigh, shin, foot] = [joints[`thigh${s}`], joints[`shin${s}`], joints[`foot${s}`]];
    const out = s === "L" ? -1 : 1; // toes point a little outwards
    const sock = blob([[-19, -26], [19, -26], [20, 0], [20 + out * 12, 14], [18 + out * 12, 27], [0 + out * 8, 30], [-18 + out * 12, 27], [-20 + out * 12, 14], [-20, 0]]);
    return (
      <g>
        <g transform={place(foot)}>
          <path d={sock} fill={INK} stroke={INK} strokeWidth={5} transform="translate(1.5 2)" />
          <path d={sock} fill={SOCKS} />
          <clipPath id={`${id}-sock${s}`}><path d={sock} /></clipPath>
          <g clipPath={`url(#${id}-sock${s})`}>
            <path d="M6,-30 Q16,2 4,34 H50 V-30 Z" fill={SOCKS_SHADE} />
            <path d="M6,-30 Q16,2 4,34 H50 V-30 Z" fill={`url(#${dots})`} />
            <path d={stroke([-16 + out * 12, 15], [14 + out * 12, 15], -4, 2)} fill={INK} />
          </g>
        </g>
        <Limb
          joints={[thigh, shin]} fill={TROUSERS} shade={TROUSERS_SHADE} dots={dots}
          segments={[
            { length: SIZE.thigh * length(`thigh${s}`), widths: [38, 40, 36, 32, 30] },
            { length: SIZE.shin * length(`shin${s}`) - 14, widths: [30, 32, 30, 27, 27] },
          ]}
          details={[
            <path key="stars" d={THIGH_STARS} fill={STAR} />,
            <g key="stars">
              <path d={SHIN_STARS} fill={STAR} />
              <path d={stroke([-24, 8], [4, 18], 4, 2.6) + stroke([-24, 142], [10, 150], 4, 2.4) + stroke([24, 128], [-4, 138], -3, 2.2)} fill={INK} />
            </g>,
          ]}
        />
      </g>
    );
  };

  const legs = (
    <g>
      <path d={blob([[-70, 0], [70, 0], [62, 44], [0, 62], [-62, 44]])} transform={place(joints.hips)} fill={TROUSERS_SHADE} stroke={INK} strokeWidth={5} />
      {leg("R")}
      {leg("L")}
    </g>
  );
  const sweater = sweaterShape(joints, idle.breath);
  const neck = ribbon([[0, 24], [0, -10], [0, -SIZE.neck - 12]], [34, 28, 28]);

  return (
    <g role="img" aria-label={`Noor, ${expression}`} filter={glitched ? `url(#${id}-misprint)` : undefined}>
      <defs>
        {/* Halftone: a small grid of dark dots, used only inside shadows. */}
        <pattern id={dots} width={7} height={7} patternUnits="userSpaceOnUse" patternTransform="rotate(40)">
          <circle cx={3.5} cy={3.5} r={1.9} fill="#2b1430" opacity={0.5} />
        </pattern>
        <pattern id={`${id}-knit`} width={13} height={11} patternUnits="userSpaceOnUse">
          <path d="M1,2 L6.5,7.5 L12,2" fill="none" stroke="#b86f12" strokeWidth={1.7} strokeLinecap="round" opacity={0.6} />
        </pattern>
        <radialGradient id={`${id}-warm`}>
          <stop offset="0" stopColor="#ffb02e" stopOpacity="0.5" />
          <stop offset="1" stopColor="#ffb02e" stopOpacity="0" />
        </radialGradient>
        {/* Misprint: fade the colours, split them into a red copy and a blue-green
            copy, slide those apart, then add them back together. */}
        <filter id={`${id}-misprint`} x="-5%" y="-5%" width="110%" height="110%" colorInterpolationFilters="sRGB">
          <feColorMatrix type="saturate" values="0.35" result="faded" />
          <feColorMatrix in="faded" values="1 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 1 0" result="red" />
          <feColorMatrix in="faded" values="0 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 1 0" result="blue" />
          <feOffset in="red" dx={-7} dy={2} result="redMoved" />
          <feOffset in="blue" dx={7} dy={-2} result="blueMoved" />
          <feBlend in="redMoved" in2="blueMoved" mode="screen" />
        </filter>
      </defs>

      {/* BACK TO FRONT */}
      <g transform={headPlace}><NoorHair layer="back" sway={idle.hairSway} /></g>
      {!pose.legsInFront && legs}

      <g transform={place(joints.neck)}>
        <Inked id={`${id}-neck`} shapes={[neck]} fill={SKIN} shade={SKIN_SHADE} shadow="M-40,-60 H40 V30 H6 C8,0 -4,-22 -40,-28 Z" ink={4} rim={0}>
          <path d="M-40,-60 H40 V30 H6 C8,0 -4,-22 -40,-28 Z" fill={`url(#${dots})`} />
        </Inked>
      </g>
      <g transform={place(joints.chest)}>
        <Inked id={`${id}-torso`} shapes={[sweater.outline]} fill={SWEATER} shade={SWEATER_SHADE} rim={0}>
          <rect x={-150} y={-160} width={300} height={320} fill={`url(#${id}-knit)`} />
          <path d={sweater.shadow} fill={SWEATER_SHADE} />
          <path d={sweater.shadow} fill={`url(#${dots})`} />
          <path d={hatching([44, -92], [0, 13], [24, -10], 11)} fill={INK} opacity={0.75} />
          <path d={sweater.rim} fill={RIM} />
          <path d={ribbon(sweater.hem, [11, 12, 12, 12, 11])} fill={CUFF} stroke={INK} strokeWidth={3} />
          <path d={ribs(sweater.hem, 11, 4)} fill={INK} />
        </Inked>
        <Inked id={`${id}-collar`} shapes={[ribbon(COLLAR, [10, 12, 13, 12, 10])]} fill={CUFF} shade={SWEATER_SHADE} shadow="M16,-150 L8,-90 H70 V-150 Z" ink={4} rim={0}>
          <path d={ribs(COLLAR, 12, 4)} fill={INK} />
        </Inked>
      </g>

      {pose.legsInFront && legs}

      <g transform={headPlace}>
        <NoorFace id={id} expression={expression} mouth={mouth} eyes={idle.blinking ? "closed" : eyes} boltLit={boltLit} />
        <NoorHair layer="front" sway={idle.hairSway} />
        <NoorBrows expression={expression} />
      </g>

      <g transform={`${place(boltJoint)} scale(${BOLT_SCALE})`}>
        <Bolt id={`${id}-bolt`} dots={dots} lit={boltLit} />
      </g>
      {arm("R")}
      {arm("L")}
    </g>
  );
}
