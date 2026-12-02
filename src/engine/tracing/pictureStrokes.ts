// Picture tracing (docs/UX.md "Trace"): a picture's outer outline, as a few strokes to follow in order. The outline
// comes from the Dot to Dot silhouette (src/engine/dots/dots.ts); `npm run lcw -- trace add` saves the strokes.

import { dist, type Point } from '../geometry/path';

/** Corner-cutting smoothing (Chaikin) of a closed polygon: each pass rounds every corner a little. */
export function smoothClosed(points: readonly Point[], passes = 2): Point[] {
  let pts = [...points];
  for (let k = 0; k < passes; k++) {
    const next: Point[] = [];
    pts.forEach((a, i) => {
      const b = pts[(i + 1) % pts.length]!;
      next.push({ x: a.x * 0.75 + b.x * 0.25, y: a.y * 0.75 + b.y * 0.25 }, { x: a.x * 0.25 + b.x * 0.75, y: a.y * 0.25 + b.y * 0.75 });
    });
    pts = next;
  }
  return pts;
}

/**
 * A closed outline cut into `count` open strokes of about equal length, in order round the shape: each starts where
 * the last one ended, and the last ends back at the start.
 */
export function splitClosed(points: readonly Point[], count: number): Point[][] {
  const ring = [...points, points[0]!];
  const cumulative = [0];
  for (let i = 1; i < ring.length; i++) cumulative.push(cumulative[i - 1]! + dist(ring[i - 1]!, ring[i]!));
  const total = cumulative[cumulative.length - 1]!;
  const at = (s: number): Point => {
    for (let i = 1; i < ring.length; i++) {
      if (cumulative[i]! >= s) {
        const span = cumulative[i]! - cumulative[i - 1]!;
        const t = span === 0 ? 0 : (s - cumulative[i - 1]!) / span;
        return { x: ring[i - 1]!.x + t * (ring[i]!.x - ring[i - 1]!.x), y: ring[i - 1]!.y + t * (ring[i]!.y - ring[i - 1]!.y) };
      }
    }
    return ring[ring.length - 1]!;
  };
  const strokes: Point[][] = [];
  for (let k = 0; k < count; k++) {
    const from = (total * k) / count;
    const to = (total * (k + 1)) / count;
    const inside = ring.filter((_, i) => cumulative[i]! > from && cumulative[i]! < to);
    strokes.push([at(from), ...inside, at(to)]);
  }
  return strokes;
}

/** How many strokes an outline of this length gets: about one per 700 page units, 2 to 5. */
export function strokeCount(length: number): number {
  return Math.max(2, Math.min(5, Math.round(length / 700)));
}

/** A stroke as SVG path data, rounded to 0.1 page units. */
export function strokeToPath(points: readonly Point[]): string {
  const r = (v: number) => Math.round(v * 10) / 10;
  return points.map((p, i) => `${i ? 'L' : 'M'}${r(p.x)} ${r(p.y)}`).join(' ');
}
