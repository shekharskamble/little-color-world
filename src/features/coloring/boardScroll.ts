/**
 * Up and down arrows on the paint board (owner request 2026-12-26: "so kids know there are more colours"). Pure, so when
 * each arrow shows and how far a tap scrolls are tested.
 */

/** Points of slack, so an arrow does not flicker on at the very end of a scroll. */
const SLACK = 4;
/** One tap scrolls this share of the visible board, so a ball or two from before stays in view as a guide. */
export const ARROW_PAGE = 0.7;

export type BoardScroll = { y: number; content: number; view: number };

/** Which arrows show: up when there is more above, down when there is more below. Neither until the board is measured. */
export function arrowsFor({ y, content, view }: BoardScroll): { up: boolean; down: boolean } {
  if (!(view > 0) || !(content > 0)) return { up: false, down: false };
  return { up: y > SLACK, down: y + view < content - SLACK };
}

/** Where a tap on an arrow scrolls to, kept inside the board's content. */
export function arrowTarget({ y, content, view }: BoardScroll, dir: 'up' | 'down'): number {
  const max = Math.max(0, content - view);
  const next = dir === 'up' ? y - view * ARROW_PAGE : y + view * ARROW_PAGE;
  return Math.min(max, Math.max(0, next));
}
