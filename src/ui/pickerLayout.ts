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
 * Three across at `share` of the width, 4:3, made flatter (down to 1.8:1, or 2.2:1 for theme cards) so 3⅓ rows fit
 * the height. When even the flattest card is too tall (a shorter iPad, or cards with a name pill), the card gets
 * narrower instead (never so narrow that four fit across), so the strip of the next row always shows (owner
 * 2026-12-07: on smaller iPads the Color lists showed no next row at all).
 */
export function pickerCardSize(boxW: number, boxH: number, share: number, labeled: boolean): { width: number; height: number } {
  const pill = labeled ? PILL : 0;
  const flattest = labeled ? FLATTEST_LABELED : FLATTEST;
  const fits = (boxH - PICKER_PAD_TOP) / ROWS_IN_VIEW - PICKER_GAP - pill;
  // Never so narrow that a fourth card fits across: every picker stays three across.
  const threeAcross = (boxW - 3 * PICKER_GAP) / 4 + 1;
  const width = Math.max(0, Math.min(boxW * share, Math.max(fits * flattest, threeAcross)));
  const picture = Math.max(width / flattest, Math.min(width * (3 / 4), fits));
  return { width, height: picture + pill };
}
