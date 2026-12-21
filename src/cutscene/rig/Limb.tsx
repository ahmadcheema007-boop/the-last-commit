// src/cutscene/rig/Limb.tsx
// Draws an arm or leg in the comic style: two rounded segments that share one
// ink outline, so the elbow or knee bends without a visible seam.
import type { ReactNode } from "react";
import { alongside, blob, INK, ribbon, RIM, stroke, type Point } from "../characters/shapes";
import type { HandShape } from "./poses";
import { place, type Joint } from "./skeleton";

// Shadows fall this way: the lamp is up and to the left, wherever the limb points.
const SHADOW_X = 0.8;
const SHADOW_Y = 0.6;

type Segment = { length: number; widths: number[] }; // half-widths, evenly spaced from top to bottom

type LimbProps = {
  joints: [Joint, Joint]; // shoulder and elbow, or hip and knee
  segments: [Segment, Segment];
  fill: string;
  shade: string;
  dots: string; // halftone pattern id
  pattern?: string; // cloth pattern id, e.g. knitting
  details?: [ReactNode, ReactNode]; // extra drawing on each segment
};

export function Limb({ joints, segments, fill, shade, dots, pattern, details }: LimbProps) {
  const drawn = segments.map(({ length, widths }, s) => {
    const line: Point[] = widths.map((_, i) => [0, (length * i) / (widths.length - 1)]);
    const angle = (joints[s].angle * Math.PI) / 180;
    // Which side of this segment faces away from the lamp, and how squarely?
    const facing = SHADOW_X * Math.cos(angle) + SHADOW_Y * Math.sin(angle);
    const side = facing > 0 ? -1 : 1; // -1 is the segment's own right-hand side
    const inner = 0.95 - 0.8 * Math.abs(facing); // where the shadow begins across the width
    const strip = (from: number, to: number) =>
      blob([...alongside(line, widths, from * side), ...alongside(line, widths, to * side).reverse()]);
    let hatch = "";
    for (let y = 16; y < length - 8; y += 13) {
      const w = widths[Math.min(widths.length - 1, Math.round((y / length) * (widths.length - 1)))];
      hatch += stroke([-side * w, y - 5], [-side * w * (inner + 0.22), y + 5], 1.5, 2.2);
    }
    return {
      shape: ribbon(line, widths),
      shadow: strip(1, inner), // stays inside the shape, so no slow clip is needed
      hatch,
      rim: -side * Math.cos(angle) > 0.25 ? strip(0.99, 0.87) : null, // only on edges facing right
    };
  });

  return (
    <g>
      {/* Ink first for both segments, nudged so the shadow side is heavier */}
      {["", "translate(2.5 3)"].map((nudge) => (
        <g key={nudge} transform={nudge || undefined} fill={INK} stroke={INK} strokeWidth={5}>
          {drawn.map(({ shape }, s) => <path key={s} d={shape} transform={place(joints[s])} />)}
        </g>
      ))}
      {drawn.map(({ shape, shadow, hatch, rim }, s) => (
        <g key={s} transform={place(joints[s])}>
          <path d={shape} fill={fill} />
          {pattern && <path d={shape} fill={`url(#${pattern})`} />}
          <path d={shadow} fill={shade} />
          <path d={shadow} fill={`url(#${dots})`} />
          <path d={hatch} fill={INK} opacity={0.75} />
          {details?.[s]}
          {rim && <path d={rim} fill={RIM} />}
        </g>
      ))}
    </g>
  );
}

// ---------- Hands ----------
// Fingers from little to index, drawn hanging down from the knuckles.
function fingerLines(shape: HandShape): Point[][] {
  return [-10.5, -3.5, 3.5, 10.5].map((x, i) => {
    const long = [-7, 0, 1, -3][i]; // fingers differ in length
    if (shape === "open") return [[x, 28], [x * 1.7, 45], [x * 2.4, 61 + long]];
    if (shape === "grip") return [[x, 28], [x * 1.15, 45], [x * 1.1 + 2, 58 + long]];
    if (shape === "point") return i === 3 ? [[x, 26], [x, 48], [x, 70]] : [[x, 24], [x, 36], [x, 35]];
    return [[x, 28], [x * 1.05, 44], [x * 0.85 - 2, 57 + long]];
  });
}

type HandProps = { joint: Joint; side: 1 | -1; shape: HandShape; skin: string; shade: string };

// side: 1 for the viewer's left hand, -1 for the right (its mirror image).
export function Hand({ joint, side, shape, skin, shade }: HandProps) {
  // Raised or pointing hands show the other face, which swaps the thumb side.
  const flip = shape === "open" || shape === "point" ? -side : side;
  const palm = ribbon([[0, -6], [0, 14], [0, 30]], [11, 16, 15]);
  const thumb = ribbon(
    shape === "open" ? [[9, 8], [23, 18], [32, 30]] : [[9, 6], [18, 20], [17, 34]],
    [7, 6.5, 5],
  );
  return (
    <g transform={`${place(joint)} scale(${flip * 1.14} 1.14)`} strokeLinejoin="round">
      <g fill={INK} stroke={INK} strokeWidth={5}><path d={palm} /><path d={thumb} /></g>
      <path d={palm} fill={skin} />
      {fingerLines(shape).map((line, i) => {
        const finger = ribbon(line, [6, 6, 4.8]);
        return (
          <g key={i}>
            <path d={finger} fill={INK} stroke={INK} strokeWidth={4} />
            <path d={finger} fill={skin} />
            <path d={stroke([line[0][0] + 3, line[0][1]], [line[2][0] + 3, line[2][1]], 0, 3)} fill={shade} />
          </g>
        );
      })}
      <path d={ribbon([[0, 2], [0, 14], [0, 27]], [9, 14, 13])} fill={skin} />
      <path d={stroke([-12, 0], [-13, 28], -2, 4)} fill={shade} />
      <path d={thumb} fill={skin} />
      <path d={stroke([10, 14], [17, 27], 1, 1.6)} fill={INK} />
    </g>
  );
}
