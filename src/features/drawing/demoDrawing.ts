import type { Stroke } from '@/engine/coloring/history';
import { PEN_WIDTH } from '@/engine/drawing/drawingPage';
import { shapeStroke } from '@/engine/drawing/shapes';

/**
 * Dev-only demo drawings for DrawScreen's `?demo=` (simulator checks and the store and social screenshots). Release
 * builds never reach this: DrawScreen only reads it under `__DEV__`. Page units, on the 1024 x 768 drawing paper.
 */
type Base = Omit<Stroke, 'points'>;

const round = (xs: number[]) => xs.map((v) => Math.round(v));

/** Points every few units along each straight piece, as a finger's would be: the canvas smooths a stroke through its
 * points, so a line given only its corners would come out round. */
function dense(xs: number[], step = 8): number[] {
  const out = xs.slice(0, 2);
  for (let i = 2; i + 1 < xs.length; i += 2) {
    const [x0, y0, x1, y1] = [xs[i - 2]!, xs[i - 1]!, xs[i]!, xs[i + 1]!];
    const n = Math.max(1, Math.ceil(Math.hypot(x1 - x0, y1 - y0) / step));
    for (let k = 1; k <= n; k++) out.push(x0 + ((x1 - x0) * k) / n, y0 + ((y1 - y0) * k) / n);
  }
  return round(out);
}

/** A closed curve r(θ) around (cx, cy). */
function polar(cx: number, cy: number, r: (t: number) => number, n = 72): number[] {
  return round(Array.from({ length: n + 1 }, (_, i) => (i / n) * 2 * Math.PI).flatMap((t) => [cx + r(t) * Math.cos(t), cy + r(t) * Math.sin(t)]));
}

/** An open arc of a circle, from angle a0 to a1 (radians, y down). */
function arc(cx: number, cy: number, r: number, a0: number, a1: number, n = 16): number[] {
  return round(Array.from({ length: n + 1 }, (_, i) => a0 + ((a1 - a0) * i) / n).flatMap((t) => [cx + r * Math.cos(t), cy + r * Math.sin(t)]));
}

/** The house demo (`?demo=1`): a wobbly house with a door, a sun, and a line of ground. */
export const DEMO_LINES: number[][] = [
  [260, 380, 420, 230, 580, 380, 260, 384],
  [290, 380, 286, 600, 556, 604, 552, 386],
  [390, 600, 392, 500, 460, 498, 462, 600],
  polar(800, 180, () => 80, 32),
  [40, 640, 300, 630, 600, 645, 990, 635],
];

/**
 * The cute demo (`?demo=cute`): a smiling sun with rays, a puffy cloud, a star, a little house with a heart window and a
 * round-topped door, two flowers, and rolling grass. Every closed part is a part to color; faces are open lines.
 */
export function cuteDemo(base: Base): Stroke[] {
  const line = (points: number[]): Stroke => ({ ...base, points: dense(points) });
  // Faces in the thin pen, so they stay lines inside the part rather than cutting it up.
  const fine = (points: number[]): Stroke => ({ ...base, width: PEN_WIDTH.thin, points: dense(points) });
  const strokes: Stroke[] = [];

  // Sun, top left, with rays and a happy face.
  const sun = { x: 165, y: 150, r: 82 };
  strokes.push(line(polar(sun.x, sun.y, () => sun.r)));
  for (let i = 0; i < 8; i++) {
    const t = (i / 8) * 2 * Math.PI + Math.PI / 8;
    strokes.push(line(round([sun.x + (sun.r + 22) * Math.cos(t), sun.y + (sun.r + 22) * Math.sin(t), sun.x + (sun.r + 50) * Math.cos(t), sun.y + (sun.r + 50) * Math.sin(t)])));
  }
  strokes.push(fine(arc(sun.x - 26, sun.y - 18, 7, -Math.PI / 2, 1.5 * Math.PI)));
  strokes.push(fine(arc(sun.x + 26, sun.y - 18, 7, -Math.PI / 2, 1.5 * Math.PI)));
  strokes.push(fine(arc(sun.x, sun.y + 20, 20, 0.2 * Math.PI, 0.8 * Math.PI, 10)));

  // A puffy cloud, top right: bumps along the top, a flat-ish bottom.
  const cloud = [
    ...arc(735, 165, 42, Math.PI * 0.5, Math.PI * 1.5),
    ...arc(800, 120, 55, Math.PI * 1.05, Math.PI * 1.95),
    ...arc(870, 150, 45, Math.PI * 1.25, Math.PI * 2.5),
  ];
  strokes.push(line([...cloud, cloud[0]!, cloud[1]!]));

  // A star between them.
  strokes.push(shapeStroke('star', 560, 110, 48, base));

  // The house: walls, roof, a round-topped door, a heart window.
  strokes.push(line([370, 400, 370, 640, 654, 640, 654, 400]));
  strokes.push(line([345, 400, 512, 250, 679, 400, 345, 400]));
  strokes.push(line([430, 640, 430, 545, ...arc(475, 545, 45, Math.PI, 2 * Math.PI, 12), 520, 640]));
  strokes.push(shapeStroke('heart', 585, 490, 42, base));

  // Two flowers on stems: a wavy five-petal outline round a middle.
  for (const f of [{ x: 180, y: 490 }, { x: 860, y: 470 }]) {
    strokes.push(line([f.x, f.y + 56, f.x + 6, 610, f.x - 4, 700]));
    strokes.push(line(polar(f.x, f.y, (t) => 80 + 24 * Math.cos(5 * t + Math.PI / 2), 90)));
    strokes.push(line(polar(f.x, f.y, () => 24, 32)));
  }

  // Rolling grass, edge to edge, so the paper under it is its own part.
  strokes.push(line(round(Array.from({ length: 41 }, (_, i) => [-12 + i * 26.2, 680 + 14 * Math.sin(i * 0.55)]).flat())));
  return strokes;
}

/**
 * How the cute demo is colored (`/color/<id>?demo=cute`, dev only): a point inside each part and a palette color by
 * name, so the screenshot shows the real swatches.
 */
export const CUTE_PAINT: readonly (readonly [x: number, y: number, swatch: string])[] = [
  [60, 330, 'light blue'], // sky
  [500, 735, 'grass'],
  [120, 175, 'sunshine'],
  [800, 165, 'white'], // cloud
  [560, 112, 'yellow'], // star
  [512, 345, 'coral'], // roof
  [400, 450, 'light yellow'], // walls
  [475, 600, 'caramel'], // door
  [585, 485, 'hot pink'], // heart window
  [180, 425, 'bubblegum'], // left flower
  [180, 490, 'sunshine'],
  [860, 405, 'lavender'], // right flower
  [860, 470, 'yellow'],
];
