import { z } from 'zod';

import { parsePath } from '../../engine/geometry/path';
import { ColorHex } from './fill';

/**
 * Seasonal backdrops (docs/CONTENT_DELIVERY.md "Seasons", owner 2026-12-08): the Sunny Meadow dressed for a season
 * on the days it runs, then the meadow again. A season is data only: colours, which meadow parts stay, vector art
 * pinned to the screen's edges, and one of the moving effects built into the app. Some ship in the app
 * (content/seasons); the signed manifest can add new ones or replace them without an app update.
 */

/** Moving effects the app can draw. A season naming one this app does not know fails to parse and is skipped. */
export const SEASON_EFFECTS = ['snow', 'lanterns', 'sparkles', 'bats'] as const;
/** Parts of the Sunny Meadow a season can keep. Hills always stay; a season can only recolour them. */
export const MEADOW_PARTS = ['sun', 'clouds', 'birds', 'doodle', 'bushes', 'bugs'] as const;
export const ART_ANCHORS = ['top-left', 'top', 'top-right', 'left', 'right', 'bottom-left', 'bottom', 'bottom-right'] as const;

export type SeasonEffect = (typeof SEASON_EFFECTS)[number];
export type MeadowPart = (typeof MEADOW_PARTS)[number];
export type ArtAnchor = (typeof ART_ANCHORS)[number];

const Day = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, 'Expected YYYY-MM-DD')
  .refine((s) => {
    const d = new Date(`${s}T00:00:00Z`);
    return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === s;
  }, 'Not a real date');

/** Path data the app's own parser accepts (so Skia never gets something odd), at most 20,000 characters. */
const PathData = z
  .string()
  .min(1)
  .max(20_000)
  .regex(/^[MmLlHhVvCcSsQqTtAaZz0-9eE.,\s+-]+$/, 'Only SVG path commands and numbers')
  .refine((d) => {
    try {
      return parsePath(d).length > 0;
    } catch {
      return false;
    }
  }, 'Unreadable path data');

const ViewBox = z.tuple([z.number().positive().max(10_000), z.number().positive().max(10_000)]);

export const SeasonShape = z
  .object({
    d: PathData,
    fill: ColorHex.optional(),
    stroke: ColorHex.optional(),
    /** Stroke width in the art's viewBox units. Strokes have round caps and joins. */
    width: z.number().positive().max(500).optional(),
    opacity: z.number().min(0).max(1).optional(),
  })
  .refine((s) => s.fill !== undefined || s.stroke !== undefined, 'A shape needs a fill or a stroke');

/** A small vector drawing: `shapes` in a `viewBox` of [width, height], drawn in order. */
export const SeasonDrawing = z.object({
  viewBox: ViewBox,
  shapes: z.array(SeasonShape).min(1).max(200),
});

/**
 * Art pinned to an edge or corner of the screen. Sizes and offsets are in scenery units, a hundredth of the screen's
 * short side, like the meadow itself. `x` and `y` move the art inward from the edges it is pinned to (from the
 * middle, rightward or downward, for `top`/`bottom`/`left`/`right`).
 */
export const SeasonArt = SeasonDrawing.extend({
  at: z.enum(ART_ANCHORS),
  x: z.number().min(-200).max(200).default(0),
  y: z.number().min(-200).max(200).default(0),
  /** Width in scenery units; the height follows the viewBox. */
  size: z.number().positive().max(200),
  /** Drawn before the hills (e.g. far-away things) instead of in front of them. */
  behind: z.boolean().default(false),
  /** Also shown on the quieter backdrop behind the colouring canvas (otherwise only on the full one). */
  sky: z.boolean().default(false),
});

export const Season = z.object({
  schemaVersion: z.literal(1),
  id: z.string().regex(/^[a-z][a-z0-9-]{1,47}$/),
  /** Raised for every change; a downloaded season replaces a built-in one with the same id only if newer. */
  version: z.number().int().positive(),
  /** Name for the owner and the tools; never shown to children. */
  name: z.string().min(1).max(60),
  /** Days it shows, inclusive, on the iPad's own calendar. Several windows let one season cover many years. */
  dates: z
    .array(z.object({ from: Day, to: Day }).refine((r) => r.from <= r.to, 'from must not be after to'))
    .min(1)
    .max(50),
  sky: z.tuple([ColorHex, ColorHex]),
  hills: z.tuple([ColorHex, ColorHex]),
  /** Optional outline along the hilltops (snow needs one to show on a pale sky). */
  hillLine: ColorHex.optional(),
  keep: z.array(z.enum(MEADOW_PARTS)).max(MEADOW_PARTS.length),
  art: z.array(SeasonArt).max(40),
  effect: z.enum(SEASON_EFFECTS).optional(),
  /** A small drawing beside the Home screen's title. */
  titleArt: SeasonDrawing.optional(),
});

export type Season = z.infer<typeof Season>;
export type SeasonArt = z.infer<typeof SeasonArt>;
export type SeasonDrawing = z.infer<typeof SeasonDrawing>;

/** Today on the device's own calendar as YYYY-MM-DD, so a season starts at local midnight in every country. */
export function localDay(now: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

/** The start of the window `day` falls in, or null when the season is not on that day. */
function startOn(season: Season, day: string): string | null {
  let start: string | null = null;
  for (const r of season.dates) if (r.from <= day && day <= r.to && (start === null || r.from > start)) start = r.from;
  return start;
}

/**
 * The season showing on `day`, or null for the plain meadow. When windows overlap, the one that started later wins
 * (a short festival inside a long one), then the id, so the choice never depends on download order.
 */
export function activeSeason(seasons: readonly Season[], day: string): Season | null {
  let best: { season: Season; start: string } | null = null;
  for (const season of seasons) {
    const start = startOn(season, day);
    if (start === null) continue;
    if (!best || start > best.start || (start === best.start && season.id < best.season.id)) best = { season, start };
  }
  return best?.season ?? null;
}

/** Built-in seasons, replaced by downloaded ones with the same id and a higher version. */
export function mergeSeasons(builtIn: readonly Season[], downloaded: readonly Season[]): Season[] {
  const byId = new Map(builtIn.map((s) => [s.id, s]));
  for (const s of downloaded) {
    const have = byId.get(s.id);
    if (!have || s.version > have.version) byId.set(s.id, s);
  }
  return [...byId.values()];
}

/** Milliseconds from `now` until the next local midnight (when the season may change). */
export function msUntilMidnight(now: Date): number {
  const next = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
  return next.getTime() - now.getTime();
}
