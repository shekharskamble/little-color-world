// Magic Reveal: the picture starts as a blank colouring page and rubbing paints its colours in (docs/UX.md "Magic
// Reveal"). Progress is counted on a coarse grid over the drawing itself (not the page's background), so a child
// never has to scrub empty sky to finish.

import type { FillStyle } from '../../content/schema/fill';
import type { RevealItem } from '../../content/schema/reveal';
import type { FillMap } from '../coloring/history';
import type { PreparedRegion } from '../coloring/hitTest';
import type { Point } from '../geometry/path';
import { boundsContain, containsPoint } from '../geometry/polygon';

/** The hidden picture's colours as fills. */
export function revealFills(item: Pick<RevealItem, 'fills'>): FillMap {
  const fills: Record<string, FillStyle> = {};
  for (const [id, color] of Object.entries(item.fills)) fills[id] = { type: 'solid', color };
  return fills;
}

/** Width of the magic rub, page units: a chunky finger-sized swipe. */
export const RUB_WIDTH = 120;
/**
 * Share of the drawing to uncover before the whole picture appears: nearly all of it (owner 2026-11-28: finishing at
 * 70–80% felt too soon), leaving only specks that are hard to find.
 */
export const REVEAL_DONE = 0.95;
const CELL = 32;

/** Grid points (page units) that lie on the drawing: any part but `background`, locked ones included. */
export function revealCells(regions: readonly PreparedRegion[], width: number, height: number, cell = CELL): Point[] {
  const parts = regions.filter((r) => r.id !== 'background');
  const out: Point[] = [];
  for (let y = cell / 2; y < height; y += cell) {
    for (let x = cell / 2; x < width; x += cell) {
      const p = { x, y };
      if (parts.some((r) => boundsContain(r.bounds, p) && containsPoint(r.subpaths, p, r.fillRule))) out.push(p);
    }
  }
  return out;
}

/**
 * Marks the cells a rub from `from` to `to` passes over (within half the rub width of the segment). `uncovered` is not
 * changed; the result is a new array, or the same one when nothing new was uncovered.
 */
export function rub(cells: readonly Point[], uncovered: readonly boolean[], from: Point, to: Point, width = RUB_WIDTH): readonly boolean[] {
  const r2 = (width / 2) ** 2;
  let out: boolean[] | null = null;
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const len2 = dx * dx + dy * dy;
  cells.forEach((c, i) => {
    if (uncovered[i]) return;
    const t = len2 === 0 ? 0 : Math.max(0, Math.min(1, ((c.x - from.x) * dx + (c.y - from.y) * dy) / len2));
    const qx = from.x + t * dx - c.x;
    const qy = from.y + t * dy - c.y;
    if (qx * qx + qy * qy > r2) return;
    out ??= [...uncovered];
    out[i] = true;
  });
  return out ?? uncovered;
}

/** Share of the drawing uncovered, 0..1 (a page with no drawing counts as done). */
export function revealed(uncovered: readonly boolean[], cellCount: number): number {
  if (cellCount === 0) return 1;
  let n = 0;
  for (let i = 0; i < cellCount; i++) if (uncovered[i]) n++;
  return n / cellCount;
}

/** The cells uncovered by a list of saved rubs (each page-unit points flattened as [x0, y0, x1, y1, …]). */
export function replay(cells: readonly Point[], rubs: readonly (readonly number[])[], width = RUB_WIDTH): readonly boolean[] {
  let state: readonly boolean[] = cells.map(() => false);
  for (const r of rubs) {
    for (let i = 0; i + 1 < r.length; i += 2) {
      const to = { x: r[i]!, y: r[i + 1]! };
      const from = i >= 2 ? { x: r[i - 2]!, y: r[i - 1]! } : to;
      state = rub(cells, state, from, to, width);
    }
  }
  return state;
}
