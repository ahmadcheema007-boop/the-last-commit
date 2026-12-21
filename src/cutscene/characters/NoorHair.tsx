// src/cutscene/characters/NoorHair.tsx
// Noor's curls. Each lock is its own shape with its own root, so it can sway
// around that root like real hair.
import { memo } from "react";
import { alongside, blob, INK, ribbon, RIM, stroke, type Point } from "./shapes";

const BASE = "#4a291d"; // warm, lamp side
const COOL = "#2a1a24"; // shadow side
const DEEP = "#170d14"; // the gaps between curls
const SHINE = "#a9683c"; // highlight strands

// root x, root y, starting direction in degrees (0 = right, 90 = down),
// length, half-width, bend (degrees turned from root to tip), and how far the
// tip curls under (150 if left out; negative flicks it outward instead).
type LockSpec = [x: number, y: number, angle: number, length: number, width: number, bend: number, tip?: number];

// Behind the neck and shoulders. Bottom locks first, crown last (on top).
const BACK: LockSpec[] = [
  [262, 316, 104, 122, 27, 22], [338, 316, 76, 122, 27, -22],
  [240, 300, 124, 158, 32, -20], [360, 300, 56, 158, 32, 20],
  [222, 285, 146, 172, 34, -50], [378, 285, 34, 172, 34, 50],
  [218, 256, 170, 176, 34, -66], [382, 256, 10, 176, 34, 66],
  [220, 226, 194, 176, 37, -76], [380, 226, -14, 176, 37, 76],
  [228, 200, 216, 176, 35, -70], [372, 200, -36, 176, 35, 72],
  [246, 180, 236, 172, 37, -56], [354, 180, -56, 170, 37, 56],
  [272, 170, 256, 160, 35, -44], [328, 170, -76, 162, 35, 44],
  [300, 170, 274, 152, 34, 26],
];

// In front: crown curls, long locks framing the face, then small forehead curls.
const FRONT: LockSpec[] = [
  [238, 186, 204, 128, 28, -88], [362, 186, -24, 128, 28, 88],
  [212, 206, 146, 206, 27, -58, -40], [388, 206, 34, 206, 27, 58, -40],
  [252, 158, 224, 126, 28, -84], [348, 158, -44, 126, 28, 84],
  [216, 196, 128, 168, 20, -40, -30], [384, 196, 52, 172, 20, 40, -30],
  [280, 146, 226, 126, 27, -92], [320, 146, -46, 126, 27, 92],
  [296, 140, 182, 112, 23, -64], [306, 140, -4, 112, 23, 66],
  [272, 158, 140, 78, 14, -44], [326, 156, 44, 82, 15, 44],
];

const STEPS = 14;

// Works out one lock: a wavy centre line that curls up at the tip.
function buildLock([x, y, angle, length, width, bend, tip = 150]: LockSpec, i: number) {
  const line: Point[] = [];
  const widths: number[] = [];
  let [px, py] = [x, y];
  for (let s = 0; s <= STEPS; s++) {
    const t = s / STEPS; // 0 at the root, 1 at the tip
    line.push([px, py]);
    // Fat in the middle, pinched by each wave, narrow at the tip.
    const pinch = 1 + 0.13 * Math.sin(t * 15 + i);
    widths.push(Math.max(2.5, width * pinch * Math.sin(Math.PI * (0.2 + 0.76 * t)) ** 0.75));
    const wave = 34 * Math.sin(t * 9 + i * 1.7);
    const tipCurl = Math.sign(bend) * tip * t ** 4;
    const heading = ((angle + bend * t + wave + tipCurl) * Math.PI) / 180;
    px += (Math.cos(heading) * length) / STEPS;
    py += (Math.sin(heading) * length) / STEPS;
  }

  // Which edge of the lock faces right, away from the lamp?
  const edges = [alongside(line, widths, 1), alongside(line, widths, -1)];
  const total = (edge: Point[]) => edge.reduce((sum, [ex]) => sum + ex, 0);
  const right = total(edges[0]) > total(edges[1]) ? 1 : -1;
  const strip = (from: number, to: number, start: number, end: number) => {
    const outer = alongside(line, widths, from * right).slice(start, end);
    const inner = alongside(line, widths, to * right).slice(start, end).reverse();
    return blob([...outer, ...inner]);
  };
  const strand = (amount: number, start: number, end: number, bow: number, thick: number) => {
    const edge = alongside(line, widths, amount * right);
    const middle = Math.round((start + end) / 2);
    return stroke(edge[start], edge[middle], bow, thick) + stroke(edge[middle], edge[end], -bow, thick);
  };

  return {
    root: [x, y] as Point,
    shape: ribbon(line, widths),
    coolSide: x + Math.cos((angle * Math.PI) / 180) * 40 > 312, // on the shadow side of the head?
    shadow: strip(0.99, 0.25, 0, STEPS + 1),
    // Dark at the root, narrowing to a point as the curl comes into the light.
    rootShadow: blob([...alongside(line, widths, 0.97).slice(0, 4), line[7], ...alongside(line, widths, -0.97).slice(0, 4).reverse()]),
    rim: strip(0.98, 0.84, 5, STEPS - 1),
    lines: strand(-0.35, 1, 10, 3, 1.8) + strand(0.3, 3, 12, -3, 2.2),
    shine: strand(-0.62, 4, 11, 2, 3.4),
    flex: 1 + 0.5 * Math.sin(i * 2.1), // some locks swing more than others
    shiny: i % 3 !== 1,
  };
}

const LAYERS = { back: BACK.map(buildLock), front: FRONT.map(buildLock) };

// The solid hair behind the locks, so no background shows through the gaps.
const MASS =
  "M300,84 C396,80 462,146 466,232 C470,306 440,366 386,380 H214 C160,366 130,306 134,232 C138,146 204,80 300,84 Z";
const CAP =
  "M203,292 C178,206 206,132 300,132 C394,132 422,206 397,292 C392,244 366,214 300,210 C234,214 208,244 203,292 Z";

type Layer = keyof typeof LAYERS;

// The drawing of one lock never changes, so memo() lets React skip it. Only
// the rotation around it (below) is updated as the hair sways.
const LockArt = memo(function LockArt({ layer, index }: { layer: Layer; index: number }) {
  const lock = LAYERS[layer][index];
  return (
    <>
      <path d={lock.shape} fill={INK} stroke={INK} strokeWidth={5} transform="translate(1.5 2)" />
      <path d={lock.shape} fill={lock.coolSide ? COOL : BASE} />
      {/* All worked out to stay inside the lock, so no slow clip is needed */}
      <path d={lock.shadow} fill={lock.coolSide ? DEEP : COOL} />
      <path d={lock.rootShadow} fill={DEEP} />
      <path d={lock.lines} fill={INK} />
      {lock.shiny && <path d={lock.shine} fill={lock.coolSide ? "#5a4468" : SHINE} />}
      {lock.coolSide && <path d={lock.rim} fill={RIM} opacity={layer === "back" ? 0.85 : 0.4} />}
    </>
  );
});

// sway: -1 to 1. 0 is at rest.
export function NoorHair({ layer, sway }: { layer: Layer; sway: number }) {
  return (
    <g>
      <path d={layer === "back" ? MASS : CAP} fill={DEEP} />
      {LAYERS[layer].map((lock, i) => (
        <g key={i} transform={`rotate(${(sway * 2.4 * lock.flex).toFixed(2)} ${lock.root.join(" ")})`}>
          <LockArt layer={layer} index={i} />
        </g>
      ))}
    </g>
  );
}
