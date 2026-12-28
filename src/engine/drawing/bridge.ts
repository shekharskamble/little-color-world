// Free Drawing (docs/UX.md "Free Drawing"): closing the small gaps a toddler leaves, without touching anything else.
// Pure TS.
//
// A photo has only pixels, so photoPage closes gaps by growing every line and shrinking it back, which also fills narrow
// corners (a zigzag's V turned into webbing, owner report 2026-12-28). A drawing has its strokes, so here only a stroke's
// two ends are looked at: an end that stops just short of another line gets a short bridge to it. The rest of the
// drawing stays exactly as drawn.

import type { Stroke } from '../coloring/history';

type Pt = { x: number; y: number; stroke: number; along: number };

/** Points along every pen stroke, about `step` apart, with how far along its stroke each one is. */
function samples(strokes: readonly Stroke[], step: number): Pt[] {
  const out: Pt[] = [];
  strokes.forEach((s, si) => {
    if (s.erase) return;
    const p = s.points;
    if (p.length < 2) return;
    let along = 0;
    out.push({ x: p[0]!, y: p[1]!, stroke: si, along });
    for (let i = 2; i + 1 < p.length; i += 2) {
      const x0 = p[i - 2]!;
      const y0 = p[i - 1]!;
      const dx = p[i]! - x0;
      const dy = p[i + 1]! - y0;
      const len = Math.hypot(dx, dy);
      const n = Math.max(1, Math.ceil(len / step));
      for (let k = 1; k <= n; k++) out.push({ x: x0 + (dx * k) / n, y: y0 + (dy * k) / n, stroke: si, along: along + (len * k) / n });
      along += len;
    }
  });
  return out;
}

/**
 * Bridges for the ends of pen strokes that stop within `maxGap` (page units, edge to edge) of another line, or of their
 * own stroke further along (a circle that does not quite close). An end already touching a line needs none. Returns the
 * bridges only; draw them with the strokes.
 */
export function gapBridges(strokes: readonly Stroke[], maxGap: number): Stroke[] {
  const pts = samples(strokes, 4);
  const length = new Map<number, number>();
  for (const p of pts) length.set(p.stroke, Math.max(length.get(p.stroke) ?? 0, p.along));
  const bridges: Stroke[] = [];
  strokes.forEach((s, si) => {
    if (s.erase || s.points.length < 4) return;
    const total = length.get(si) ?? 0;
    const ends = [
      { x: s.points[0]!, y: s.points[1]!, along: 0 },
      { x: s.points[s.points.length - 2]!, y: s.points[s.points.length - 1]!, along: total },
    ];
    for (const end of ends) {
      let best: Pt | null = null;
      let bestGap = maxGap;
      for (const p of pts) {
        const other = strokes[p.stroke]!;
        // Its own stroke counts only well away from this end, or the line would bridge to itself where it starts.
        if (p.stroke === si && Math.abs(p.along - end.along) < Math.max(3 * maxGap, 2 * s.width)) continue;
        const gap = Math.hypot(p.x - end.x, p.y - end.y) - (s.width + other.width) / 2;
        if (gap <= 0) {
          best = null; // already touching a line: no bridge
          bestGap = -1;
          break;
        }
        if (gap < bestGap) {
          bestGap = gap;
          best = p;
        }
      }
      if (best && bestGap > 0) {
        const width = Math.min(s.width, strokes[best.stroke]!.width);
        bridges.push({ regionId: s.regionId, color: s.color, width, points: [end.x, end.y, Math.round(best.x), Math.round(best.y)] });
      }
    }
  });
  return bridges;
}
