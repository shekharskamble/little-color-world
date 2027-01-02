// Tiny enclosed spaces in a picture (owner 2027-01-01: "couldnt color a small space beside the fin"). The importer
// locks every space under about 7×7 units into one white `small-hole` shape, as a toddler's finger could not hit it.
// With zoom it can, so each such space becomes a tiny part of its own. Eye shines stay white. Pure TS, used by
// `npm run lcw -- page open-holes`.

import type { ColoringPage, Region } from '../../content/schema/page';
import { flattenPath, type Point, type Subpath } from '../geometry/path';
import { area, containsPoint } from '../geometry/polygon';

/** The id prefix of a tiny part (validatePage lets these be smaller than other `small` parts). */
export const TINY_PREFIX = 'tiny-';
/** The smallest space that becomes a part, as a fraction of the page: about 2×2 units. Smaller ones stay white. */
export const TINY_MIN_AREA = 0.000005;
/** A solid black shape smaller than this (a fraction of the page) around a space is an eye, and the space its shine. */
const EYE_MAX = 0.015;
/** A shine is at most this share of its eye (as in the importer). */
const SHINE_SHARE = 0.3;

export type OpenHolesResult = { page: ColoringPage; opened: number; kept: number };

/** Splits a path into its subpaths as strings, one per `M`. Null when a subpath starts with a relative `m`. */
function splitSubpaths(d: string): string[] | null {
  const parts = d.split(/(?=[Mm])/).map((s) => s.trim()).filter(Boolean);
  return parts.every((p) => p.startsWith('M')) ? parts : null;
}

function centre(sp: Subpath): Point {
  const n = sp.points.length;
  return { x: sp.points.reduce((t, p) => t + p.x, 0) / n, y: sp.points.reduce((t, p) => t + p.y, 0) / n };
}

/**
 * Turns the page's locked `small-hole` spaces into tiny parts (`tiny-1`, `tiny-2`, …, `small: true`), drawn where the
 * white shape was, under the lines. Spaces too small to matter and eye shines stay in `small-hole`. Other regions and
 * their ids are unchanged, so saved colouring still fits. A page without `small-hole`, or already opened, comes back as
 * it is.
 */
export function openSmallHoles(page: ColoringPage): OpenHolesResult {
  const index = page.regions.findIndex((r) => r.id === 'small-hole');
  if (index < 0 || page.regions.some((r) => r.id.startsWith(TINY_PREFIX))) return { page, opened: 0, kept: 0 };
  const hole = page.regions[index]!;
  const pieces = splitSubpaths(hole.d);
  if (!pieces) return { page, opened: 0, kept: 0 };

  const [, , w, h] = page.viewBox;
  const pageArea = w * h;
  const flat = pieces.map((d) => ({ d, sp: flattenPath(d)[0] })).filter((p): p is { d: string; sp: Subpath } => !!p.sp && p.sp.points.length >= 3);
  // A piece inside another is a hole in it (even-odd): it goes with the piece around it.
  const groups: { d: string[]; outer: Subpath; inner: Subpath[] }[] = [];
  const byArea = [...flat].sort((a, b) => area([b.sp]) - area([a.sp]));
  for (const p of byArea) {
    const at = p.sp.points[0]!;
    const parent = groups.find((g) => containsPoint([g.outer], at, 'nonzero'));
    if (parent) {
      parent.d.push(p.d);
      parent.inner.push(p.sp);
    } else groups.push({ d: [p.d], outer: p.sp, inner: [] });
  }

  // The artwork's solid shapes, for telling an eye's shine from a space between lines.
  const artwork = page.regions.find((r) => r.id === 'artwork');
  const solids = artwork ? flattenPath(artwork.d).map((sp) => ({ sp, area: area([sp]) })) : [];
  const isShine = (g: (typeof groups)[number], size: number) => {
    const c = centre(g.outer);
    let smallest = Infinity;
    for (const s of solids) {
      if (s.area <= size / SHINE_SHARE || s.area >= smallest) continue;
      if (containsPoint([s.sp], c, 'nonzero')) smallest = s.area;
    }
    return smallest < EYE_MAX * pageArea;
  };

  const tiny: Region[] = [];
  const keep: string[] = [];
  for (const g of groups) {
    const size = area([g.outer]) - area(g.inner);
    if (size < TINY_MIN_AREA * pageArea || isShine(g, size)) keep.push(...g.d);
    else tiny.push({ id: `${TINY_PREFIX}${tiny.length + 1}`, d: g.d.join(' '), fillRule: 'evenodd', locked: false, small: true });
  }
  if (tiny.length === 0) return { page, opened: 0, kept: keep.length };
  const regions = [...page.regions];
  regions.splice(index, 1, ...tiny, ...(keep.length ? [{ ...hole, d: keep.join(' ') }] : []));
  return { page: { ...page, regions }, opened: tiny.length, kept: keep.length };
}

/**
 * The reverse, for content packs read by apps before 1.2 (their validator rejects tiny parts): every tiny part goes
 * back into the locked white `small-hole` shape, in its place under the lines.
 */
export function closeSmallHoles(page: ColoringPage): ColoringPage {
  const tiny = page.regions.filter((r) => r.id.startsWith(TINY_PREFIX));
  if (tiny.length === 0) return page;
  const old = page.regions.find((r) => r.id === 'small-hole');
  const d = [...tiny.map((r) => r.d), ...(old ? [old.d] : [])].join(' ');
  const merged: Region = { id: 'small-hole', d, fillRule: 'evenodd', locked: true, defaultFill: { type: 'solid', color: '#FFFFFF' } };
  const at = page.regions.findIndex((r) => r.id.startsWith(TINY_PREFIX));
  const rest = page.regions.filter((r) => !r.id.startsWith(TINY_PREFIX) && r.id !== 'small-hole');
  rest.splice(Math.min(at, rest.length), 0, merged);
  return { ...page, regions: rest };
}
