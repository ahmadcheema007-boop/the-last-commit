// src/cutscene/characters/Inked.tsx
// One comic-style shape: ink outline, flat colour, cool shadow and rim light.
import type { ReactNode } from "react";
import { INK, RIM } from "./shapes";

type InkedProps = {
  id: string; // unique name for this shape's clip and mask
  shapes: string[]; // paths that join into one shape, e.g. upper arm + forearm
  fill: string;
  shade: string; // the colour on the shadow side
  shadow?: string; // path of the shadow area
  ink?: number; // outline thickness on the lit side
  rim?: number; // width of the rim light; 0 for none
  children?: ReactNode; // extra details, cut off at the shape's edge
};

export function Inked({ id, shapes, fill, shade, shadow, ink = 5, rim = 5, children }: InkedProps) {
  return (
    <g>
      {/* Outline: a solid ink copy, plus a second one nudged down and right.
          That makes the line thin on the lit side and heavy on the shadow side. */}
      {["", "translate(3 3.5)"].map((nudge) => (
        <g key={nudge} transform={nudge || undefined} fill={INK} stroke={INK} strokeWidth={ink} strokeLinejoin="round">
          {shapes.map((d, i) => <path key={i} d={d} />)}
        </g>
      ))}
      <g fill={fill}>{shapes.map((d, i) => <path key={i} d={d} />)}</g>

      <clipPath id={`${id}-clip`}>{shapes.map((d, i) => <path key={i} d={d} />)}</clipPath>
      <g clipPath={`url(#${id}-clip)`}>
        {shadow && <path d={shadow} fill={shade} />}
        {children}
        {rim > 0 && (
          <>
            {/* Rim light: colour the whole shape, but hide everything covered by
                a copy moved to the left. Only a sliver on the right survives. */}
            <mask id={`${id}-rim`} maskUnits="userSpaceOnUse" x={0} y={0} width={600} height={780}>
              <rect width={600} height={780} fill="#fff" />
              <g transform={`translate(${-rim} ${-rim * 0.2})`} fill="#000">
                {shapes.map((d, i) => <path key={i} d={d} />)}
              </g>
            </mask>
            <g mask={`url(#${id}-rim)`} fill={RIM}>{shapes.map((d, i) => <path key={i} d={d} />)}</g>
          </>
        )}
      </g>
    </g>
  );
}
