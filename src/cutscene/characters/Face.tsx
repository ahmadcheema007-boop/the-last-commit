// src/cutscene/characters/Face.tsx
// Eyes, eyebrows and mouth, shared by the human characters. Each expression is
// a row of numbers in a table, so tuning a face means changing numbers.
import { INK, stroke } from "./shapes";
import type { Expression, EyeState, MouthShape } from "./types";

// ---------- Eyes ----------
type EyeLook = {
  outer: number; // height of the upper lid near the temple
  inner: number; // height of the upper lid near the nose (low = stern, high = sad)
  bottom: number; // depth of the lower lid
  iris: number; // size of the coloured part (small = frightened)
};
const EYE_LOOKS: Record<Expression, EyeLook> = {
  happy: { outer: 19, inner: 18, bottom: 10, iris: 1.04 },
  scared: { outer: 26, inner: 27, bottom: 18, iris: 0.74 },
  determined: { outer: 18, inner: 6, bottom: 12, iris: 0.98 },
  sad: { outer: 10, inner: 21, bottom: 13, iris: 1 },
  glitched: { outer: 23, inner: 23, bottom: 17, iris: 1 },
};

type EyeProps = {
  id: string; // unique name for this eye's clip shape
  x: number;
  y: number;
  side: 1 | -1; // 1 = viewer's left eye, -1 = viewer's right eye (mirrored)
  expression: Expression;
  state: EyeState;
  irisColor: string;
};

// Drawn as the viewer's left eye: outer corner at x = -22, inner corner at 22.
export function Eye({ id, x, y, side, expression, state, irisColor }: EyeProps) {
  const place = `translate(${x} ${y}) scale(${side} 1)`;

  if (state === "closed") {
    // Happy eyes close in an upward curve; every other mood droops.
    const happy = expression === "happy";
    return (
      <g transform={place} fill={INK}>
        <path d={stroke([-25, happy ? 5 : 1], [22, happy ? 6 : 4], happy ? -7 : 5, 4.5)} />
        <path d={stroke([-22, 4], [-32, happy ? 4 : 9], 0, 2.5) + stroke([-15, happy ? 0 : 8], [-23, happy ? -5 : 16], 0, 2.5)} />
      </g>
    );
  }

  const { outer, inner, bottom, iris } = EYE_LOOKS[expression];
  const top = `C-15,${-outer} 9,${-inner * 1.15} 22,3`;
  const shape = `M-22,2 ${top} C13,${bottom + 2} -12,${bottom + 3} -22,2 Z`;
  // The group is mirrored for the right eye, so multiply by side to undo that:
  // both eyes then look the same way and catch the lamp on the same side.
  const irisX = (state === "left" ? -8 : state === "right" ? 8 : 0) * side;
  const glitched = expression === "glitched";

  return (
    <g transform={place}>
      <clipPath id={id}>
        <path d={shape} />
      </clipPath>
      <path d={shape} fill={glitched ? "#dfe9ee" : "#f7ecdf"} />
      <g clipPath={`url(#${id})`}>
        <g transform={`translate(${irisX} -1) scale(${iris})`}>
          <circle r={12.5} fill={glitched ? "#ffffff" : irisColor} stroke={glitched ? "#6d8797" : "#2a130c"} strokeWidth={3} />
          <circle r={5.5} fill={glitched ? "#b9cdd8" : INK} />
          {!glitched && <circle cx={-4.5 * side} cy={-5} r={3.2} fill="#fff" />}
        </g>
        {/* The upper lid's shadow falling on the eyeball */}
        <path d={`M-22,2 ${top}`} fill="none" stroke="#3a2230" strokeWidth={9} opacity={0.38} />
        {glitched && <path d="M-30,-11 h60 M-30,-4 h60 M-30,3 h60 M-30,10 h60" stroke="#4d7186" strokeWidth={1.6} opacity={0.7} />}
      </g>
      {/* Upper lash line: thick, with a flick at the outer corner */}
      <path d={`M-28,-3 L-22,3 ${top} C9,${-inner * 1.15 - 6} -14,${-outer - 7} -28,-3 Z`} fill={INK} />
      <path d={stroke([-20, -4], [-31, -11], 0, 2.4)} fill={INK} />
      {/* Lower lid and the fold above the eye: thin inner lines */}
      <path d={stroke([-17, bottom - 2], [14, bottom - 2], -2.5, 1.7)} fill={INK} />
      <path d={stroke([-18, -outer * 0.75 - 8], [17, -inner * 0.8 - 7], -3, 1.6)} fill={INK} opacity={0.65} />
    </g>
  );
}

// ---------- Eyebrows ----------
// y moves the brow (negative = raised). angle: positive slants down towards
// the nose (stern), negative slants up (sad, frightened).
const BROW_LOOKS: Record<Expression, { y: number; angle: number }> = {
  happy: { y: -3, angle: -2 },
  scared: { y: -11, angle: -15 },
  determined: { y: 8, angle: 17 },
  sad: { y: -1, angle: -19 },
  glitched: { y: -6, angle: -4 },
};

type BrowProps = { x: number; y: number; side: 1 | -1; expression: Expression; color: string };

export function Brow({ x, y, side, expression, color }: BrowProps) {
  const look = BROW_LOOKS[expression];
  return (
    <g transform={`translate(${x} ${y + look.y}) scale(${side} 1) rotate(${look.angle})`}>
      <path d="M-28,7 Q-10,-9 17,-6 C25,-5 26,4 19,5 Q-6,0 -28,7 Z" fill={color} stroke={INK} strokeWidth={1.5} />
      {/* A few single hairs, so it isn't a solid bar */}
      <path d={stroke([20, 3], [14, -6], 0, 1.4) + stroke([10, 2], [3, -7], 0, 1.4) + stroke([-1, 1], [-9, -5], 0, 1.2)} fill={INK} />
    </g>
  );
}

// ---------- Mouth ----------
// How far each expression lifts (+) or drops (-) the corners of the mouth.
const CORNER_LIFT: Record<Expression, number> = { happy: 7, scared: -4, determined: -1, sad: -7, glitched: 0 };

// Half-width, and how far the top and bottom lips open from the middle.
// O is drawn as an oval instead, and closed/MBP are lines.
const OPEN_MOUTHS: Record<"open" | "wide" | "E", { w: number; top: number; bottom: number }> = {
  open: { w: 19, top: -5, bottom: 22 },
  wide: { w: 28, top: -8, bottom: 30 },
  E: { w: 28, top: -6, bottom: 15 },
};

type MouthProps = { id: string; x: number; y: number; shape: MouthShape; expression: Expression; lip: string };

export function Mouth({ id, x, y, shape, expression, lip }: MouthProps) {
  const lift = CORNER_LIFT[expression];
  const at = `translate(${x} ${y})`;

  if (shape === "closed") {
    const w = expression === "happy" ? 27 : 21;
    return (
      <g transform={at}>
        <path d={`M${-w + 5},${-lift * 0.7} Q-7,${lift * 0.5 - 7} 0,${lift * 0.5 - 4} Q7,${lift * 0.5 - 7} ${w - 5},${-lift * 0.7} Q0,${lift + 17} ${-w + 5},${-lift * 0.7} Z`} fill={lip} />
        <path d={stroke([-w, -lift], [w, -lift], lift * 0.75, 3)} fill={INK} />
        <path d={stroke([-w - 3, -lift - 3], [-w + 3, -lift + 3], 0, 2.4) + stroke([w + 3, -lift - 3], [w - 3, -lift + 3], 0, 2.4)} fill={INK} />
        <path d={stroke([-9, 15], [9, 15], 1.5, 2)} fill={INK} opacity={0.6} />
      </g>
    );
  }

  if (shape === "MBP") {
    // Lips squeezed together: thinner lips and a flat, pressed line.
    return (
      <g transform={at}>
        <path d="M-18,0 Q-7,-7 0,-5 Q7,-7 18,0 Q0,13 -18,0 Z" fill={lip} stroke={INK} strokeWidth={1.5} />
        <path d={stroke([-21, -lift * 0.3], [21, -lift * 0.3], lift * 0.15, 3.4)} fill={INK} />
      </g>
    );
  }

  // Open mouths: one outline, used both to draw the mouth and to clip what's inside.
  let outline = "M-11,3 A11,14 0 1 1 11,3 A11,14 0 1 1 -11,3 Z"; // O
  if (shape !== "O") {
    const { w, top, bottom } = OPEN_MOUTHS[shape];
    outline = `M${-w},${-lift} Q0,${top + lift * 0.6} ${w},${-lift} Q${w * 0.8},${bottom} 0,${bottom} Q${-w * 0.8},${bottom} ${-w},${-lift} Z`;
  }
  return (
    <g transform={at}>
      <path d={outline} fill={lip} stroke={lip} strokeWidth={9} strokeLinejoin="round" />
      <clipPath id={id}>
        <path d={outline} />
      </clipPath>
      <g clipPath={`url(#${id})`}>
        <rect x={-50} y={-30} width={100} height={100} fill="#3d0f1a" />
        {shape === "wide" && <ellipse cy={29} rx={17} ry={11} fill="#c9525f" />}
        {shape === "open" && <ellipse cy={22} rx={12} ry={8} fill="#c9525f" />}
        {shape === "E" && (
          <>
            <rect x={-50} y={-30} width={100} height={70} fill="#f7ecdf" />
            <path d={stroke([-28, 4], [28, 4], 1.5, 2)} fill={INK} />
          </>
        )}
        {(shape === "wide" || shape === "open") && (
          <path d={`M-50,-30 H50 V${2 - lift * 0.3} Q0,${5 + lift * 0.4} -50,${2 - lift * 0.3} Z`} fill="#f7ecdf" />
        )}
      </g>
      <path d={outline} fill="none" stroke={INK} strokeWidth={3} strokeLinejoin="round" />
    </g>
  );
}
