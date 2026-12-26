/**
 * Up and down arrows on the paint board (owner request 2026-12-26: "so kids know there are more colours"). The arrows
 * have their own rows above and below the balls, and the balls between them always show whole (owner: "I still see
 * cropping"): the window is a whole number of ball slots tall and every scroll stops on a slot. Pure, so when each arrow
 * shows, how tall the window is and where a tap scrolls are tested.
 */

/** Points of slack, so an arrow does not flicker on at the very end of a scroll. */
const SLACK = 4;
/** One tap scrolls this share of the visible board (rounded to whole balls), so a ball from before stays in view. */
export const ARROW_PAGE = 0.7;

export type BoardScroll = { y: number; content: number; view: number };

/** Which arrows show: up when there is more above, down when there is more below. Neither until the board is measured. */
export function arrowsFor({ y, content, view }: BoardScroll): { up: boolean; down: boolean } {
  if (!(view > 0) || !(content > 0)) return { up: false, down: false };
  return { up: y > SLACK, down: y + view < content - SLACK };
}

/** The window's height: as many whole `slot`s as fit in `available` (at least one), so no ball is cut off at rest. */
export function windowHeight(available: number, slot: number): number {
  if (!(available > 0) || !(slot > 0)) return 0;
  return Math.max(1, Math.floor(available / slot)) * slot;
}

/** Where a tap on an arrow scrolls to: about ARROW_PAGE of the window, at least one ball, on a whole slot, in bounds. */
export function arrowTarget({ y, content, view }: BoardScroll, dir: 'up' | 'down', slot: number): number {
  const max = Math.max(0, content - view);
  const balls = Math.max(1, Math.round((view * ARROW_PAGE) / slot));
  const from = Math.round(y / slot);
  const next = (dir === 'up' ? from - balls : from + balls) * slot;
  return Math.min(max, Math.max(0, next));
}
