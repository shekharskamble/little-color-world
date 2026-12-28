// The Draw rail's fit (docs/UX.md "Free Drawing"): one column of buttons when there is room, two when one column would
// make them too small for small fingers (an iPad mini or a phone). Pure, for tests.

/** The groups on the rail, top to bottom: free form and the five shapes; the three widths; the eraser. */
export const RAIL_GROUPS = [6, 3, 1] as const;
/** A rail button's diameter at full scale (the colouring rail's small buttons), and its ring slot's extra (14). */
export const BUTTON_D = 56;
export const RING_GROW = 14;
/** The tick's size at full scale. */
export const DONE_D = 104;
/** Below this scale, one column's buttons are under about 44 pt: use two columns. */
const MIN_ONE_COLUMN = 0.78;

export type RailLayout = { columns: 1 | 2; scale: number };

/** How many rows the rail has with this many columns. */
export function railRows(columns: number): number {
  return RAIL_GROUPS.reduce((n, g) => n + Math.ceil(g / columns), 0);
}

/**
 * The scale that fits a column layout in the panel's measured height exactly (owner 2026-12-28: the tick overflowed):
 * the buttons and the tick scale; ring slots, the two dividers (4 + 2 × 8), the rail's padding (2 × 10), the panel's
 * padding and gaps (each `pad`, twice) and the two lips do not.
 */
export function fitScale(panelH: number, rows: number, pad: number, lip: number): number {
  const fixed = rows * RING_GROW + 2 * (4 + 16) + 2 * 10 + 4 * pad + 2 * lip;
  return (panelH - fixed) / (rows * BUTTON_D + DONE_D);
}

/** The layout for a panel this tall, never larger than `maxScale`. */
export function railLayout(panelH: number, maxScale: number, pad: number, lip: number): RailLayout {
  if (panelH <= 0) return { columns: 1, scale: maxScale };
  const one = fitScale(panelH, railRows(1), pad, lip);
  if (one >= Math.min(maxScale, MIN_ONE_COLUMN)) return { columns: 1, scale: Math.min(maxScale, one) };
  return { columns: 2, scale: Math.max(0.3, Math.min(maxScale, fitScale(panelH, railRows(2), pad, lip))) };
}
