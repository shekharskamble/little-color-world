import { arrowTarget, arrowsFor } from './boardScroll';

describe('board scroll arrows', () => {
  it('shows no arrows until the board is measured or when everything fits', () => {
    expect(arrowsFor({ y: 0, content: 0, view: 0 })).toEqual({ up: false, down: false });
    expect(arrowsFor({ y: 0, content: 400, view: 500 })).toEqual({ up: false, down: false });
  });

  it('shows down at the top, both in the middle, up at the bottom', () => {
    expect(arrowsFor({ y: 0, content: 2000, view: 500 })).toEqual({ up: false, down: true });
    expect(arrowsFor({ y: 700, content: 2000, view: 500 })).toEqual({ up: true, down: true });
    expect(arrowsFor({ y: 1500, content: 2000, view: 500 })).toEqual({ up: true, down: false });
  });

  it('scrolls most of a board per tap and stops at the ends', () => {
    expect(arrowTarget({ y: 0, content: 2000, view: 500 }, 'down')).toBe(350);
    expect(arrowTarget({ y: 1400, content: 2000, view: 500 }, 'down')).toBe(1500);
    expect(arrowTarget({ y: 100, content: 2000, view: 500 }, 'up')).toBe(0);
  });
});
