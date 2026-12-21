// src/cutscene/characters/shapes.ts
// Small helpers that build SVG path text, so organic shapes (curls, arms,
// ink strokes) come from a few numbers instead of long hand-typed paths.

export const INK = "#0d080c"; // outline colour for every character
export const RIM = "#79b8ff"; // cool light catching the shadow-side edge

export type Point = [x: number, y: number];

const f = (n: number) => n.toFixed(1);

// A smooth closed curve that passes through every point.
export function blob(points: Point[]): string {
  const n = points.length;
  let d = `M${f(points[0][0])},${f(points[0][1])}`;
  for (let i = 0; i < n; i++) {
    const [before, a, b, after] = [points[(i + n - 1) % n], points[i], points[(i + 1) % n], points[(i + 2) % n]];
    // Aim each bend using the neighbouring points, so corners flow together.
    d += `C${f(a[0] + (b[0] - before[0]) / 6)},${f(a[1] + (b[1] - before[1]) / 6)}`;
    d += ` ${f(b[0] - (after[0] - a[0]) / 6)},${f(b[1] - (after[1] - a[1]) / 6)} ${f(b[0])},${f(b[1])}`;
  }
  return d + "Z";
}

// The direction pointing sideways (90 degrees) from a line at point i.
function sideways(line: Point[], i: number): Point {
  const [ax, ay] = line[Math.max(0, i - 1)];
  const [bx, by] = line[Math.min(line.length - 1, i + 1)];
  const length = Math.hypot(bx - ax, by - ay) || 1;
  return [-(by - ay) / length, (bx - ax) / length];
}

// Follows a centre line, staying `amount` of the half-width to one side of it.
// amount 1 and -1 are the two edges; 0 is the middle.
export function alongside(line: Point[], widths: number[], amount: number): Point[] {
  return line.map(([x, y], i) => {
    const [sx, sy] = sideways(line, i);
    return [x + sx * widths[i] * amount, y + sy * widths[i] * amount];
  });
}

// A ribbon with rounded ends and a changing width: used for arms, fingers and curls.
export function ribbon(line: Point[], widths: number[]): string {
  const last = line.length - 1;
  const cap = (i: number, direction: 1 | -1): Point => {
    const [sx, sy] = sideways(line, i);
    return [line[i][0] + sy * widths[i] * 0.8 * direction, line[i][1] - sx * widths[i] * 0.8 * direction];
  };
  return blob([
    cap(0, -1),
    ...alongside(line, widths, 1),
    cap(last, 1),
    ...alongside(line, widths, -1).reverse(),
  ]);
}

// One pen stroke: pointed at both ends and `width` thick in the middle.
// bend pushes the middle sideways to curve it.
export function stroke([ax, ay]: Point, [bx, by]: Point, bend: number, width: number): string {
  const length = Math.hypot(bx - ax, by - ay) || 1;
  const [sx, sy] = [-(by - ay) / length, (bx - ax) / length];
  const [mx, my] = [(ax + bx) / 2, (ay + by) / 2];
  const middle = (offset: number) => `${f(mx + sx * offset)},${f(my + sy * offset)}`;
  return `M${f(ax)},${f(ay)}Q${middle(bend * 2 + width)} ${f(bx)},${f(by)}Q${middle(bend * 2 - width)} ${f(ax)},${f(ay)}Z`;
}

// A row of parallel pen strokes. `step` is the gap from one to the next and
// `reach` is the direction and length of each. Lengths vary a little.
export function hatching(start: Point, step: Point, reach: Point, count: number, width = 2.4): string {
  return Array.from({ length: count }, (_, i) => {
    const size = 0.8 + 0.2 * Math.sin(i * 2.3);
    const from: Point = [start[0] + step[0] * i, start[1] + step[1] * i];
    return stroke(from, [from[0] + reach[0] * size, from[1] + reach[1] * size], 1.5, width);
  }).join("");
}
