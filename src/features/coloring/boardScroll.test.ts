import { arrowTarget, arrowsFor, windowHeight } from './boardScroll';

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

  it('makes the window a whole number of balls tall, so none is cut off', () => {
    expect(windowHeight(800, 74)).toBe(740); // 10 balls
    expect(windowHeight(60, 74)).toBe(74); // never less than one
    expect(windowHeight(0, 74)).toBe(0);
  });

  it('scrolls about 70% of the window per tap, on whole balls, and stops at the ends', () => {
    const view = 740; // 10 balls of 74
    expect(arrowTarget({ y: 0, content: 5000, view }, 'down', 74)).toBe(7 * 74);
    expect(arrowTarget({ y: 7 * 74, content: 5000, view }, 'up', 74)).toBe(0);
    expect(arrowTarget({ y: 4000, content: 5000, view }, 'down', 74)).toBe(5000 - view);
    expect(arrowTarget({ y: 100, content: 5000, view }, 'up', 74)).toBe(0);
  });

  it('moves at least one ball on a tiny window', () => {
    expect(arrowTarget({ y: 0, content: 1000, view: 74 }, 'down', 74)).toBe(74);
  });
});
