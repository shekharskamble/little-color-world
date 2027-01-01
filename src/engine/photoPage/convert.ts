// A photo of a drawing or a colouring sheet → a colouring page (docs/ROADMAP.md D18, trial 2026-12-28). Pure TS.
//
//   1. Shrink to a working size; keep each pixel's brightness and how coloured it is (bitmap.toChannels).
//   2. Even out the light: divide by the paper's brightness under each pixel (bitmap.paperLevel).
//   3. Lines are pixels clearly darker than the paper and nearly colourless (or very dark). Specks are dropped. A solid
//      dark mass (black crayon, the table, a shadow) is hollowed to its outline after step 4.
//   4. Close small gaps: grow the lines by `gap` and shrink them back (a morphological closing), so paint cannot leak
//      through a line that does not quite meet. Every line then grows by a pixel ring, so thin ones read clearly.
//   5. Every enclosed area not touching the edge becomes a region; tiny ones are merged into the lines. The area round
//      the drawing stays paper, like the built-in pages (no background).
//   6. Trace each region, grown a little under the lines so no paper shows between paint and line, and the lines
//      themselves as one locked "artwork" region drawn on top (as converted clipart pages are).

import type { ColoringPage, Region } from '../../content/schema/page';

import { components, dilate, distancesTo, erode, growRings, paperLevel, toChannels, within, type Mask, type RgbaImage } from './bitmap';
import { boundaryLoops, loopsToPath, simplifyLoop } from './trace';

export type PhotoPageOptions = {
  /** Long side of the working bitmap in pixels. More is sharper and slower. */
  workSize: number;
  /** A pixel is line if it is darker than this fraction of the paper's brightness. */
  threshold: number;
  /** Largest line gap closed, as a fraction of the long side. */
  gap: number;
  /** Line weight, as a fraction of the long side: lines grow by a sixth of it on each side (at least 1 pixel), and the band left round a hollowed mass is this wide. */
  minLine: number;
  /**
   * Also make parts of the areas that reach the photo's edge (the sky and ground of a landscape), closed off by the
   * edge. Off, the area round a drawing stays paper, like the built-in pages.
   */
  edgeAreas: boolean;
};

export const DEFAULT_OPTIONS: PhotoPageOptions = { workSize: 1200, threshold: 0.72, gap: 0.008, minLine: 0.005, edgeAreas: false };

const PAGE_WIDTH = 1024;
/** Regions below this fraction of the page are merged into the lines; up to SMALL they are marked small. */
const DROP = 0.0003;
const SMALL = 0.004;
/** Specks of line below this fraction of the working area are dropped. */
const SPECK = 0.00004;
/** A line pixel's colour (largest channel minus smallest) is below this; above, it is colouring-in. */
const COLOURLESS = 0.16;
/** Darker than this fraction of the paper counts as line whatever its colour (a dark brown or navy marker). */
const VERY_DARK = 0.38;
/** A pixel this coloured counts towards `stats.coloured`. */
const COLOURED = 0.22;
/** Dark areas thicker than about twice this (fraction of the long side) are a filled shape, the table or a shadow. */
const THICK = 0.022;
const MAX_REGIONS = 199;
const INK = '#1E1B2E';

export type PhotoPageResult = {
  page: ColoringPage;
  /** The working-size line mask, for debugging and tests. */
  lines: Mask;
  stats: {
    width: number;
    height: number;
    regions: number;
    small: number;
    merged: number;
    /** Share of the photo that is clearly coloured (crayon, paint): above about 0.12 the sheet was coloured in (owner photos 2026-12-28: drawings with some crayon 1–6%, coloured-in sheets 17–30%). */
    coloured: number;
    ms: number;
    /** Milliseconds per step. */
    timings: Record<string, number>;
  };
};

export function photoToPage(
  img: RgbaImage,
  meta: { id: string; title: string; themeId: string },
  options: Partial<PhotoPageOptions> = {},
): PhotoPageResult {
  const started = Date.now();
  const o = { ...DEFAULT_OPTIONS, ...options };
  // How long each step took, for tuning on the device (dev logs).
  const timings: Record<string, number> = {};
  let lapStart = started;
  const lap = (name: string) => {
    const now = Date.now();
    timings[name] = now - lapStart;
    lapStart = now;
  };
  const { luma, chroma } = toChannels(img, o.workSize);
  const { width: w, height: h } = luma;
  const long = Math.max(w, h);
  lap('read');
  const paper = paperLevel(luma);
  lap('paper');

  // A line is clearly darker than the paper and nearly colourless (pencil, black or grey pen), or very dark whatever its
  // colour. Crayon colouring-in is coloured, so it stays paper and can be painted over.
  let lines: Mask = { width: w, height: h, data: new Uint8Array(w * h) };
  let colouredPixels = 0;
  for (let i = 0; i < w * h; i++) {
    if (chroma.data[i]! > COLOURED) colouredPixels++;
    const level = luma.data[i]! / paper.data[i]!;
    lines.data[i] = (level < o.threshold && chroma.data[i]! < COLOURLESS) || level < VERY_DARK ? 1 : 0;
  }

  lap('lines');
  // Specks.
  {
    const c = components(lines, 8);
    const speck = Math.max(4, SPECK * w * h);
    for (let i = 0; i < w * h; i++) {
      const l = c.labels[i]!;
      if (l && c.sizes[l]! < speck) lines.data[i] = 0;
    }
  }

  lap('specks');
  const gap = Math.max(1, Math.round((o.gap * long) / 2));
  lines = erode(dilate(lines, gap), gap);
  lap('close gaps');
  lines = hollow(lines, Math.round(THICK * long), Math.max(2, Math.round(o.minLine * long)));
  lap('hollow');
  // One pixel ring bolder all round: thin pen and pencil lines read clearly, and paint meets them without a hairline gap.
  lines = growRings(lines, Math.max(1, Math.round((o.minLine * long) / 6)));

  lap('thicken');
  const built = buildPage(lines, meta, o.edgeAreas, lap);
  return {
    page: built.page,
    lines: built.lines,
    stats: {
      width: w,
      height: h,
      regions: built.regions,
      small: built.small,
      merged: built.merged,
      coloured: colouredPixels / (w * h),
      ms: Date.now() - started,
      timings,
    },
  };
}

/**
 * Free Drawing (docs/UX.md "Free Drawing"): a child's own lines, already a clean mask (rasterize.ts), become a page. No
 * lighting or speck clean-up is needed; small gaps are still closed (a toddler's circle rarely quite meets) and solid
 * scribbles hollowed. The area round the drawing is a part too (`edgeAreas`), so the sky can be painted.
 */
export function linesToPage(
  drawn: Mask,
  meta: { id: string; title: string; themeId: string },
  options: {
    gap?: number;
    edgeAreas?: boolean;
    hollow?: boolean;
    /**
     * How loosely the lines are traced, in pixels. Looser is smoother when zoomed in (a tight trace keeps every pixel
     * step); `underLines` should then be at least as much, so no paper shows between a part's paint and its line.
     */
    lineTolerance?: number;
    /** How many pixel rings each part reaches under the lines (default 1). */
    underLines?: number;
  } = {},
): PhotoPageResult {
  const started = Date.now();
  const timings: Record<string, number> = {};
  let lapStart = started;
  const lap = (name: string) => {
    const now = Date.now();
    timings[name] = now - lapStart;
    lapStart = now;
  };
  const { width: w, height: h } = drawn;
  const long = Math.max(w, h);
  const gap = Math.max(1, Math.round(((options.gap ?? DEFAULT_OPTIONS.gap) * long) / 2));
  let lines = erode(dilate(drawn, gap), gap);
  lap('close gaps');
  // A child's own solid scribble is what they meant (and overlapping pen lines at a corner would hollow into blobs), so
  // a drawing can skip this.
  if (options.hollow ?? true) lines = hollow(lines, Math.round(THICK * long), Math.max(2, Math.round(DEFAULT_OPTIONS.minLine * long)));
  lap('hollow');
  const built = buildPage(lines, meta, options.edgeAreas ?? true, lap, options.lineTolerance, options.underLines);
  return {
    page: built.page,
    lines: built.lines,
    stats: { width: w, height: h, regions: built.regions, small: built.small, merged: built.merged, coloured: 0, ms: Date.now() - started, timings },
  };
}

/** Steps 5 and 6: the enclosed areas become regions, the lines one locked region on top. */
function buildPage(
  lines: Mask,
  meta: { id: string; title: string; themeId: string },
  edgeAreas: boolean,
  lap: (name: string) => void,
  lineTolerance?: number,
  underLines = 1,
): { page: ColoringPage; lines: Mask; regions: number; small: number; merged: number } {
  const { width: w, height: h } = lines;
  // Enclosed areas.
  const open: Mask = { width: w, height: h, data: new Uint8Array(w * h) };
  for (let i = 0; i < w * h; i++) open.data[i] = lines.data[i] ? 0 : 1;
  const areas = components(open, 4);
  const pageArea = w * h;
  const kept: { label: number; size: number }[] = [];
  let merged = 0;
  for (let l = 1; l <= areas.count; l++) {
    if (areas.touchesEdge[l] && !edgeAreas) continue;
    if (areas.sizes[l]! < DROP * pageArea) { merged++; continue; }
    kept.push({ label: l, size: areas.sizes[l]! });
  }
  kept.sort((a, b) => b.size - a.size);
  merged += Math.max(0, kept.length - MAX_REGIONS);
  const regions = kept.slice(0, MAX_REGIONS);
  const keep = new Uint8Array(areas.count + 1);
  for (const r of regions) keep[r.label] = 1;
  // Dropped areas become line, so they read as part of the drawing rather than an unpaintable hole.
  for (let i = 0; i < w * h; i++) {
    const l = areas.labels[i]!;
    if (l && (edgeAreas || !areas.touchesEdge[l]) && !keep[l]) lines.data[i] = 1;
  }

  lap('areas');
  const scale = PAGE_WIDTH / w;
  const tolerance = 0.9;
  const out: Region[] = [];
  let small = 0;
  // Each area's bounding box, so it is grown and traced in a small crop rather than the whole image.
  // Typed arrays indexed by area label (a Map lookup per pixel is slow on Hermes, which has no JIT).
  const bx0 = new Int32Array(areas.count + 1).fill(w);
  const by0 = new Int32Array(areas.count + 1).fill(h);
  const bx1 = new Int32Array(areas.count + 1).fill(-1);
  const by1 = new Int32Array(areas.count + 1).fill(-1);
  for (let y = 0; y < h; y++) {
    const row = y * w;
    for (let x = 0; x < w; x++) {
      const l = areas.labels[row + x]!;
      if (!l || !keep[l]) continue;
      if (x < bx0[l]!) bx0[l] = x;
      if (x > bx1[l]!) bx1[l] = x;
      if (y < by0[l]!) by0[l] = y;
      if (y > by1[l]!) by1[l] = y;
    }
  }
  // Draw order: bigger areas first, though they never overlap except under the lines.
  regions.forEach((r, i) => {
    const pad = 3;
    const cx = Math.max(0, bx0[r.label]! - pad);
    const cy = Math.max(0, by0[r.label]! - pad);
    const cw = Math.min(w, bx1[r.label]! + pad + 1) - cx;
    const ch = Math.min(h, by1[r.label]! + pad + 1) - cy;
    const m: Mask = { width: cw, height: ch, data: new Uint8Array(cw * ch) };
    for (let y = 0; y < ch; y++) {
      for (let x = 0; x < cw; x++) if (areas.labels[(y + cy) * w + x + cx] === r.label) m.data[y * cw + x] = 1;
    }
    // Grow one pixel ring (the 8 neighbours) under the lines only, never into a neighbouring area or the paper outside.
    let grown = growUnderLines(m, lines.data, w, cx, cy);
    for (let ring = 1; ring < underLines; ring++) grown = growUnderLines(grown, lines.data, w, cx, cy);
    const loops = boundaryLoops(grown).map((loop) => simplifyLoop(loop, tolerance).map((p) => ({ x: p.x + cx, y: p.y + cy })));
    const isSmall = r.size < SMALL * pageArea;
    if (isSmall) small++;
    out.push({
      id: `${isSmall ? 'small-' : 'part-'}${i + 1}`,
      d: loopsToPath(loops, scale),
      fillRule: 'evenodd',
      locked: false,
      ...(isSmall ? { small: true } : {}),
    });
  });
  lap('trace parts');
  out.push({
    id: 'artwork',
    d: loopsToPath(boundaryLoops(lines).map((loop) => simplifyLoop(loop, lineTolerance ?? tolerance * 0.6)), scale),
    fillRule: 'evenodd',
    defaultFill: { type: 'solid', color: INK },
    locked: true,
  });

  lap('trace lines');
  const page: ColoringPage = {
    schemaVersion: 1,
    id: meta.id,
    version: 1,
    themeId: meta.themeId,
    title: meta.title,
    ageBand: 'all',
    viewBox: [0, 0, PAGE_WIDTH, Math.round(h * scale)],
    background: '#FFFFFF',
    outlineColor: INK,
    regions: out,
    outline: [],
  };
  return { page, lines, regions: regions.length, small, merged };
}

/**
 * Turns every solid dark mass (a black-crayon beak, the table at the edge of the photo, a shadow) into its own outline,
 * `band` pixels wide, so it becomes a shape that can be painted instead of a black blot. A mass is what survives
 * shrinking the lines by `r` and growing them back; ordinary lines are thinner than 2r and vanish.
 */
function hollow(lines: Mask, r: number, band: number): Mask {
  if (r < 2) return lines;
  const core0 = erode(lines, r);
  // Most drawings have no mass at all: then skip the rest.
  if (!core0.data.includes(1)) return lines;
  // One distance pass gives both the mass (within r of what survived) and its inside (within r − band), which is the
  // mass shrunk by the band.
  const d = distancesTo(core0);
  const core = within(d, r - band, lines.width, lines.height);
  const out = new Uint8Array(lines.data.length);
  for (let i = 0; i < out.length; i++) out[i] = lines.data[i] && !core.data[i] ? 1 : 0;
  return { width: lines.width, height: lines.height, data: out };
}

/**
 * The area plus every line pixel touching it (sides or corners), in the area's crop. Run once per area, so written out
 * for Hermes (no JIT) instead of a distance transform.
 */
function growUnderLines(m: Mask, lineData: Uint8Array, imageWidth: number, cx: number, cy: number): Mask {
  const { width: cw, height: ch } = m;
  const src = m.data;
  const out = new Uint8Array(src.length);
  for (let y = 0; y < ch; y++) {
    const row = y * cw;
    const lineRow = (y + cy) * imageWidth + cx;
    for (let x = 0; x < cw; x++) {
      const k = row + x;
      if (src[k]) {
        out[k] = 1;
        continue;
      }
      if (!lineData[lineRow + x]) continue;
      const l = x > 0;
      const r = x < cw - 1;
      if (
        (l && src[k - 1]) ||
        (r && src[k + 1]) ||
        (y > 0 && (src[k - cw] || (l && src[k - cw - 1]) || (r && src[k - cw + 1]))) ||
        (y < ch - 1 && (src[k + cw] || (l && src[k + cw - 1]) || (r && src[k + cw + 1])))
      ) {
        out[k] = 1;
      }
    }
  }
  return { width: cw, height: ch, data: out };
}

