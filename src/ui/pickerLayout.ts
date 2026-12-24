/**
 * Card size in the picture pickers (src/ui/PickerGrid.tsx; docs/UX.md "Pickers"). Pure, so it can be tested for every
 * iPad size.
 */
export const PICKER_GAP = 32;
export const PICKER_PAD_TOP = 16;
/** Rows in view: a third of a row peeks out at the bottom, so children can see there is more (owner 2026-11-29). */
export const ROWS_IN_VIEW = 3.35;
/** The flattest a card's picture gets (width / height). Theme cards go flatter: their covers fit the drawing itself. */
const FLATTEST = 1.8;
const FLATTEST_LABELED = 2.2;
/** Room under a card for its name pill (CatalogCard's outer padding). */
export const PILL = 23;

/**
 * Compact layout (a phone in landscape, src/ui/compact.ts): one full row and half of the next, so the cards stay big
 * enough to see on a 375–440 point tall screen; a smaller name pill and gap.
 */
export const COMPACT_ROWS_IN_VIEW = 1.5;
export const COMPACT_GAP = 16;
export const COMPACT_PAD_TOP = 8;
export const COMPACT_PILL = 14;
/** How much of the next row may show in compact layout, and what to aim for when it falls outside. */
export const COMPACT_PEEK_MIN = 0.25;
export const COMPACT_PEEK_MAX = 0.7;
export const COMPACT_PEEK_TARGET = 0.35;

/**
 * Three across at `share` of the width, 4:3, made flatter (down to 1.8:1, or 2.2:1 for theme cards) so 3⅓ rows fit
 * the height. When even the flattest card is too tall (a shorter iPad, or cards with a name pill), the card gets
 * narrower instead (never so narrow that four fit across), so the strip of the next row always shows (owner
 * 2026-12-07: on smaller iPads the Color lists showed no next row at all).
 */
export function pickerCardSize(
  boxW: number,
  boxH: number,
  share: number,
  labeled: boolean,
  compact = false,
): { width: number; height: number } {
  const gap = compact ? COMPACT_GAP : PICKER_GAP;
  const pill = labeled ? (compact ? COMPACT_PILL : PILL) : 0;
  const flattest = labeled ? FLATTEST_LABELED : FLATTEST;
  const fits = (boxH - (compact ? COMPACT_PAD_TOP : PICKER_PAD_TOP)) / (compact ? COMPACT_ROWS_IN_VIEW : ROWS_IN_VIEW) - gap - pill;
  // Never so narrow that a fourth card fits across: every picker stays three across.
  const threeAcross = (boxW - 3 * gap) / 4 + 1;
  const width = Math.max(0, Math.min(boxW * share, Math.max(fits * flattest, threeAcross)));
  const picture = Math.max(width / flattest, Math.min(width * (3 / 4), fits));
  if (!compact || width <= 0) return { width, height: picture + pill };
  // Compact: the card is often capped by width, so the rows can land almost exactly on the bottom edge, leaving no
  // strip of the next row. Then make the cards a little flatter until about a third of the next row shows.
  const room = boxH - COMPACT_PAD_TOP;
  const rows = room / (picture + pill + gap);
  const peek = rows % 1;
  if (peek >= COMPACT_PEEK_MIN && peek <= COMPACT_PEEK_MAX) return { width, height: picture + pill };
  const target = Math.floor(rows) + (peek > COMPACT_PEEK_MAX ? 1 : 0) + COMPACT_PEEK_TARGET;
  return { width, height: room / target - gap };
}
