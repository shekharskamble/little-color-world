// Free Drawing (docs/UX.md "Free Drawing"): the blank canvas the child draws on, and turning the finished drawing into a
// page to colour. Pure TS.

import type { ColoringPage } from '../../content/schema/page';
import type { Stroke } from '../coloring/history';
import { linesToPage, type PhotoPageResult } from '../photoPage/convert';

import { rasterizeStrokes } from './rasterize';

/** The canvas: one paper-white part covering the whole page, so every pen stroke belongs to it. 4:3, like the iPad. */
export const DRAW_CANVAS: ColoringPage = {
  schemaVersion: 1,
  id: 'draw-canvas',
  version: 1,
  themeId: 'drawings',
  title: 'Draw',
  ageBand: 'all',
  viewBox: [0, 0, 1024, 768],
  background: '#FFFFFF',
  outlineColor: '#1E1B2E',
  regions: [{ id: 'paper', d: 'M0 0 H1024 V768 H0 Z', fillRule: 'nonzero', locked: false }],
  outline: [],
};

/** Where the drawing in progress autosaves (artwork table), apart from every page. */
export const DRAFT_ID = 'draw:draft';

/** The pen's ink: the same as every page's lines. */
export const INK = '#1E1B2E';

/** Pen widths in page units, and the eraser's (it rubs out pen lines). */
export const PEN_WIDTH = { thin: 12, medium: 22, thick: 36 } as const;
export const ERASER_WIDTH = 64;
export type PenSize = keyof typeof PEN_WIDTH;

/** Whether there is anything drawn to colour (eraser rubs alone do not count). */
export function hasInk(strokes: readonly Stroke[]): boolean {
  return strokes.some((s) => !s.erase && s.points.length >= 2);
}

/**
 * Gaps closed in a drawing, as a fraction of the long side: about 25 page units. A toddler's lines nearly meet far more
 * often than they meet (a wall stopping short of the roof), much more than in a photo of a careful drawing.
 */
export const DRAWING_GAP = 0.025;

/**
 * The drawing as a page: its lines (at about 1000 pixels, plenty for finger lines) become one locked line layer, every
 * shape they close a part, and the paper round them a part too, so the sky can be painted. Solid scribbles stay solid.
 */
export function drawingToPage(strokes: readonly Stroke[], id: string): PhotoPageResult {
  const lines = rasterizeStrokes(strokes, DRAW_CANVAS.viewBox, 1000);
  return linesToPage(lines, { id, title: 'My drawing', themeId: 'drawings' }, { edgeAreas: true, gap: DRAWING_GAP, hollow: false });
}
