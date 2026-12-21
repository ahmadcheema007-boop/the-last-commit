// src/cutscene/characters/NoorHead.tsx
// Noor's face, on its own 600 x 760 drawing board. Noor.tsx places it on the
// head bone. memo() skips redrawing it while its props stay the same, which is
// most of the time: the hair and body move far more often than the face.
import { memo } from "react";
import { Brow, Eye, Mouth } from "./Face";
import { Inked } from "./Inked";
import { SKIN, SKIN_LIGHT, SKIN_SHADE } from "./noorDesign";
import { hatching, INK, stroke } from "./shapes";
import type { Expression, EyeState, MouthShape } from "./types";

const LIP = "#a04f45";

// ---------- Head ----------
const FACE =
  "M208,236 C204,276 206,312 221,342 C236,372 272,404 300,404 C328,404 364,372 379,342 C394,312 396,276 392,236 C388,160 212,160 208,236 Z";
// Right side of the face, following the brow, cheekbone and jaw.
const FACE_SHADOW =
  "M410,170 H346 C362,214 374,244 367,272 C364,288 378,302 370,322 C360,350 334,366 318,384 C310,394 300,398 284,400 V420 H410 Z";
// The hair's shadow across the forehead.
const HAIR_SHADOW = "M190,150 H410 V262 Q388,232 362,240 Q344,222 318,236 Q300,220 278,234 Q256,222 240,242 Q216,240 206,272 L190,280 Z";
const NOSE_SHADOW = "M303,290 C307,306 317,318 318,328 C317,337 306,338 299,337 C308,331 307,312 303,290 Z";
const FRECKLES = [[230, 326], [241, 334], [250, 325], [262, 335], [273, 328], [329, 328], [340, 335], [351, 326], [361, 334], [371, 325], [294, 316], [307, 319]];

type NoorFaceProps = { id: string; expression: Expression; mouth: MouthShape; eyes: EyeState; boltLit: boolean };

export const NoorFace = memo(function NoorFace({ id, expression, mouth, eyes, boltLit }: NoorFaceProps) {
  const dots = `url(#${id}-dots)`;
  return (
    <g>
      <Inked id={`${id}-face`} shapes={[FACE]} fill={SKIN} shade={SKIN_SHADE} shadow={FACE_SHADOW} ink={5}>
        {/* Lamp light on the forehead, cheekbone and chin */}
        <path d="M212,262 C224,240 262,238 286,246 C262,250 228,262 214,296 Z" fill={SKIN_LIGHT} />
        <path d="M216,322 C230,308 256,308 272,320 C262,332 232,338 220,336 Z" fill={SKIN_LIGHT} />
        <path d="M280,386 Q292,379 304,386 Q294,396 280,386 Z" fill={SKIN_LIGHT} />
        <path d={HAIR_SHADOW} fill={SKIN_SHADE} />
        <path d={HAIR_SHADOW + FACE_SHADOW} fill={dots} />
        {/* Blush, hatched like a printed comic */}
        <ellipse cx={246} cy={334} rx={24} ry={12} fill="#d4573f" opacity={0.42} />
        <ellipse cx={356} cy={334} rx={22} ry={12} fill="#b03a48" opacity={0.42} />
        <path d={hatching([352, 352], [7, -5], [12, 14], 6)} fill={INK} opacity={0.75} />
        <path d={hatching([369, 250], [1, 10], [22, 5], 5, 2)} fill={INK} opacity={0.7} />
        {boltLit && <ellipse cx={300} cy={416} rx={110} ry={48} fill={`url(#${id}-warm)`} />}
      </Inked>
      {FRECKLES.map(([x, y]) => (
        <ellipse key={`${x},${y}`} cx={x} cy={y} rx={2.3} ry={1.9} fill="#753a28" />
      ))}

      {/* Nose: shadow down one side, a lit tip, and two nostril strokes */}
      <path d={NOSE_SHADOW} fill={SKIN_SHADE} />
      <ellipse cx={297} cy={322} rx={5} ry={4} fill={SKIN_LIGHT} />
      <path d={stroke([286, 326], [289, 335], -2, 2.6) + stroke([291, 337], [310, 337], 2, 3.2) + stroke([315, 325], [312, 335], 2, 2.6)} fill={INK} />

      <Eye id={`${id}-eyeL`} x={259} y={294} side={1} expression={expression} state={eyes} irisColor="#7a4526" />
      <Eye id={`${id}-eyeR`} x={341} y={294} side={-1} expression={expression} state={eyes} irisColor="#6b3c26" />
      <Mouth id={`${id}-mouth`} x={300} y={362} shape={mouth} expression={expression} lip={LIP} />
    </g>
  );
});

// Drawn after the front hair, so the eyebrows stay visible over the curls.
export function NoorBrows({ expression }: { expression: Expression }) {
  return (
    <g>
      <Brow x={257} y={262} side={1} expression={expression} color="#38201a" />
      <Brow x={343} y={262} side={-1} expression={expression} color="#2a1820" />
    </g>
  );
}
