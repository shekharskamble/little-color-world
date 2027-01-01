import { TINY_PREFIX } from '../coloring/smallHoles';
import type { FillStyle } from '../../content/schema/fill';
import type { NumberItem } from '../../content/schema/number';
import type { ColoringPage } from '../../content/schema/page';
import type { FillMap } from '../coloring/history';
import type { PreparedRegion } from '../coloring/hitTest';
import type { Point } from '../geometry/path';
import { boundsContain, containsPoint, distanceToEdges } from '../geometry/polygon';

/**
 * Where a part's number goes: the roomiest visible spot inside it, `r` page units from the nearest edge (its own, or a
 * part drawn above it). The number's dot is sized from `r`.
 */
export type Label = { x: number; y: number; r: number };

/** The saved number spots of an item, as Labels. */
export function savedLabels(item: Pick<NumberItem, 'labels'>): Map<string, Label> {
  return new Map(Object.entries(item.labels).map(([id, [x, y, r]]) => [id, { x, y, r }]));
}

/** Number spots ready to save in an item: [x, y, room], rounded to 0.1 page units. */
export function labelsToSave(labels: ReadonlyMap<string, Label>): Record<string, [number, number, number]> {
  const round = (v: number) => Math.round(v * 10) / 10;
  return Object.fromEntries([...labels].map(([id, l]) => [id, [round(l.x), round(l.y), round(l.r)]]));
}

/** A numbered part must fit a dot this big (radius, page units), or it should be preset instead. */
export const MIN_LABEL_RADIUS = 18;

const GRID = 24;

/** The number spot for every numbered part of `item` on `page` (prepared with prepareRegions). */
export function labelPoints(regions: readonly PreparedRegion[], item: Pick<NumberItem, 'parts'>): Map<string, Label> {
  const out = new Map<string, Label>();
  regions.forEach((r, i) => {
    if (item.parts[r.id] === undefined) return;
    const above = regions.slice(i + 1);
    const room = (p: Point) => roomAt(r, above, p);
    // A coarse grid over the part, then two finer passes around the best spot so far.
    const { minX, minY, maxX, maxY } = r.bounds;
    let step = Math.max(maxX - minX, maxY - minY) / GRID;
    let best: Label = { x: (minX + maxX) / 2, y: (minY + maxY) / 2, r: 0 };
    const tryAt = (x: number, y: number) => {
      const d = room({ x, y });
      if (d > best.r) best = { x, y, r: d };
    };
    for (let x = minX + step / 2; x < maxX; x += step) for (let y = minY + step / 2; y < maxY; y += step) tryAt(x, y);
    for (let pass = 0; pass < 2; pass++) {
      const { x: cx, y: cy } = best;
      step /= 4;
      for (let dx = -4; dx <= 4; dx++) for (let dy = -4; dy <= 4; dy++) tryAt(cx + dx * step, cy + dy * step);
    }
    out.set(r.id, best);
  });
  return out;
}

/** Distance from `p` to the nearest edge of part `r` or a part drawn above it; 0 when `p` is not visibly inside `r`. */
function roomAt(r: PreparedRegion, above: readonly PreparedRegion[], p: Point): number {
  if (!boundsContain(r.bounds, p) || !containsPoint(r.subpaths, p, r.fillRule)) return 0;
  let d = distanceToEdges(r.subpaths, p);
  for (const a of above) {
    if (!boundsContain(a.bounds, p, d)) continue;
    if (containsPoint(a.subpaths, p, a.fillRule)) return 0;
    d = Math.min(d, distanceToEdges(a.subpaths, p));
  }
  return d;
}

const solid = (color: string): FillStyle => ({ type: 'solid', color });

/** The finished picture: every numbered part in its colour, plus the preset parts. */
export function referenceFills(item: NumberItem): FillMap {
  const fills: Record<string, FillStyle> = {};
  for (const [id, color] of Object.entries(item.preset)) fills[id] = solid(color);
  for (const [id, n] of Object.entries(item.parts)) fills[id] = solid(item.palette[n - 1]!);
  return fills;
}

/**
 * What the screen draws: the preset parts, a pale tint of the picked colour on the unfilled parts with its number (the
 * hint, docs/UX.md), and the child's own fills over all of that.
 */
export function displayFills(item: NumberItem, fills: FillMap, picked: number | null): FillMap {
  const shown: Record<string, FillStyle> = {};
  for (const [id, color] of Object.entries(item.preset)) shown[id] = solid(color);
  if (picked !== null) {
    const tint = solid(mixWithWhite(item.palette[picked - 1]!, 0.72));
    for (const [id, n] of Object.entries(item.parts)) if (n === picked && !fills[id]) shown[id] = tint;
  }
  return { ...shown, ...fills };
}

/** Finished when every numbered part has a fill, whatever its colour (no grading, docs/UX.md). */
export function isNumberPictureDone(item: NumberItem, fills: FillMap): boolean {
  const ids = Object.keys(item.parts);
  return ids.length > 0 && ids.every((id) => fills[id] !== undefined);
}

/** `#RRGGBB` moved `amount` (0..1) of the way to white. */
export function mixWithWhite(hex: string, amount: number): string {
  const n = parseInt(hex.slice(1), 16);
  const ch = (shift: number) => {
    const c = (n >> shift) & 255;
    return Math.round(c + (255 - c) * amount)
      .toString(16)
      .padStart(2, '0');
  };
  return `#${ch(16)}${ch(8)}${ch(0)}`;
}

/**
 * The parts a page leaves to the child (everything not locked), apart from tiny parts: spaces between lines, opened for
 * zoom (engine/coloring/smallHoles.ts), which activities leave white as they always were.
 */
export function colourableIds(page: ColoringPage): string[] {
  return page.regions.filter((r) => !r.locked && !r.id.startsWith(TINY_PREFIX)).map((r) => r.id);
}

/**
 * A number's height in page units: one size for every part, like a printed worksheet (owner 2026-11-26), shrunk only
 * for a part too narrow for it. Every numbered part has at least MIN_LABEL_RADIUS of room, so it never gets tiny.
 */
export function numberSize(room: number): number {
  return Math.min(32, room * 1.6);
}
