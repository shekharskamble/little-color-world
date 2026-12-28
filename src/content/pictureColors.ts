import colorsJson from '../../content/colors.json';
import type { FillStyle } from './schema/fill';

/**
 * Hand-picked colours for pictures (content/colors.json: page id → part id → colour), chosen part by part from the
 * labelled previews (`npm run lcw -- page preview <id>`). Trace colours its picture with them when the outline is
 * finished (docs/UX.md "Trace: pictures"). Parts left out stay white.
 */
const COLORS = colorsJson as Readonly<Record<string, Readonly<Record<string, string>>>>;

/** A picture's hand-picked colours as solid fills, or undefined when it has none. */
export function pictureColors(pageId: string): Record<string, FillStyle> | undefined {
  const parts = COLORS[pageId];
  if (!parts) return undefined;
  const out: Record<string, FillStyle> = {};
  for (const [id, color] of Object.entries(parts)) out[id] = { type: 'solid', color };
  return out;
}

/** Every page with hand-picked colours (for the content test). */
export function pagesWithColors(): string[] {
  return Object.keys(COLORS);
}
