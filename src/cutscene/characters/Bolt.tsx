// src/cutscene/characters/Bolt.tsx
// BOLT, Noor's shoebox-sized robot with one big headlight eye.
// Drawn around (0, 0), the middle of its neck, so any scene can place it.
import { memo } from "react";
import { hatching, INK, RIM, stroke } from "./shapes";

type BoltProps = {
  id: string; // unique prefix for gradients
  dots: string; // id of the halftone dot pattern to shade with
  lit: boolean; // headlight on or off
};

const RIVETS = [[-62, -88], [62, -88], [-62, -16], [62, -16]];

// memo: BOLT is only redrawn when his light changes, not every time he moves.
export const Bolt = memo(function Bolt({ id, dots, lit }: BoltProps) {
  return (
    <g stroke={INK} strokeWidth={3} strokeLinejoin="round" strokeLinecap="round">
      <defs>
        <radialGradient id={`${id}-lamp`}>
          <stop offset="0" stopColor="#fffdf0" />
          <stop offset="0.5" stopColor="#ffe58a" />
          <stop offset="1" stopColor="#f5a623" />
        </radialGradient>
        <radialGradient id={`${id}-glow`}>
          <stop offset="0.3" stopColor="#ffd36b" stopOpacity="0.5" />
          <stop offset="1" stopColor="#ffb02e" stopOpacity="0" />
        </radialGradient>
      </defs>

      {/* Stubby legs and feet; the soles are at y = 162 */}
      {[-30, 30].map((x) => (
        <g key={x} transform={`translate(${x} 116)`}>
          <rect x={-8} y={0} width={16} height={26} fill="#5a6480" />
          <path d="M-20,46 V34 Q-20,22 -6,22 H8 Q21,22 21,36 V46 Z" fill={x < 0 ? "#a9b0a8" : "#66708e"} strokeWidth={5} />
        </g>
      ))}

      {/* Heavy ink edge: a dark copy of his silhouette, nudged down and right */}
      <g fill={INK} strokeWidth={8} transform="translate(2 2.5)">
        <rect x={-56} y={6} width={112} height={112} rx={6} />
        <rect x={-74} y={-104} width={148} height={98} rx={8} />
        <rect x={-86} y={-68} width={172} height={34} rx={6} />
      </g>

      {/* Body: lit panel, shadow side with dots, thin rim light */}
      <path d="M-20,-10 h40 v22 h-40 z" fill="#4d565b" />
      <rect x={-56} y={6} width={112} height={112} rx={6} fill="#a9b0a8" />
      <path d="M22,8 H55 V117 H6 Z" fill="#5a6480" stroke="none" />
      <path d="M22,8 H55 V117 H6 Z" fill={`url(#${dots})`} stroke="none" />
      <path d="M53,12 V114" stroke={RIM} />
      <rect x={-32} y={26} width={64} height={62} rx={4} fill="none" strokeWidth={2.5} />
      <path d="M-55,96 q14,-10 22,4 q10,2 6,17 h-28 z" fill="#a5532e" stroke="none" />

      {/* Antenna, side dials and head box */}
      <path d="M30,-105 l5,-9 l8,2 l7,-9" fill="none" strokeWidth={4} />
      <circle cx={53} cy={-124} r={5.5} fill="#e0303f" />
      <rect x={-86} y={-68} width={18} height={34} rx={6} fill="#8a9390" />
      <rect x={68} y={-68} width={18} height={34} rx={6} fill="#4a5474" />
      <rect x={-74} y={-104} width={148} height={98} rx={8} fill="#c3c9bf" />
      <path d="M50,-102 H66 Q72,-102 72,-94 V-14 Q72,-8 66,-8 H-30 Q46,-22 50,-102 Z" fill="#66708e" stroke="none" />
      <path d="M50,-102 H66 Q72,-102 72,-94 V-14 Q72,-8 66,-8 H-30 Q46,-22 50,-102 Z" fill={`url(#${dots})`} stroke="none" />
      <path d="M71,-94 V-16" stroke={RIM} />
      <path d="M-73,-103 h34 q-4,16 -18,14 q-2,12 -16,12 z" fill="#a5532e" stroke="none" />
      {/* Scratches and hatching */}
      <path d={stroke([-66, -34], [-50, -20], 1, 2) + stroke([-60, -40], [-48, -29], 1, 1.8) + hatching([46, -30], [6, -6], [8, 14], 4, 2)} fill={INK} stroke="none" />
      {RIVETS.map(([x, y]) => (
        <circle key={`${x},${y}`} cx={x} cy={y} r={3.6} fill="#7d8786" strokeWidth={2} />
      ))}

      {/* Headlight eye */}
      <circle cx={1.5} cy={-52} r={42} fill={INK} />
      <circle cy={-54} r={40} fill="#7d8786" />
      <path d="M28,-82 A40,40 0 0 1 -12,-16 A44,44 0 0 0 28,-82 Z" fill="#4a5474" stroke="none" />
      <circle cy={-54} r={30} fill={lit ? `url(#${id}-lamp)` : "#2b3338"} strokeWidth={4} />
      <path d="M-13,-78 V-30 M0,-82 V-26 M13,-78 V-30" stroke={lit ? "#c97a12" : "#475259"} strokeWidth={2} />
      <path d="M-20,-66 q4,-10 14,-13" fill="none" stroke="#fff" strokeWidth={4.5} opacity={lit ? 1 : 0.35} />
      {lit && <circle cy={-54} r={95} fill={`url(#${id}-glow)`} stroke="none" />}
    </g>
  );
});
