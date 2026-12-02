import type { ColoringPage } from '../../content/schema/page';
import { prepareRegions } from '../coloring/hitTest';
import { connectMove, isDotsDone, numberSpots, signedArea, silhouette, simplifyClosed } from './dots';

const square = [
  { x: 100, y: 100 },
  { x: 400, y: 100 },
  { x: 400, y: 400 },
  { x: 100, y: 400 },
];

describe('joining dots', () => {
  it('joins the next dot when the finger reaches it, by drag or tap', () => {
    expect(connectMove(square, 1, square[0]!, square[1]!)).toBe(2);
    expect(connectMove(square, 2, null, { x: 410, y: 390 })).toBe(3);
  });

  it('never skips a dot: tapping a later one does nothing', () => {
    expect(connectMove(square, 1, null, square[2]!)).toBe(1);
  });

  it('joins several dots in order in one fast swipe', () => {
    expect(connectMove(square, 1, square[0]!, square[1]!)).toBe(2);
    const swipe = [square[1]!, square[2]!, square[3]!];
    let joined = 2;
    for (let i = 1; i < swipe.length; i++) joined = connectMove(square, joined, swipe[i - 1]!, swipe[i]!);
    expect(isDotsDone(square, joined)).toBe(true);
  });

  it('puts numbers outside the shape', () => {
    const [n1, n2, n3, n4] = numberSpots(square, 30);
    expect(n1!.x).toBeLessThan(100);
    expect(n1!.y).toBeLessThan(100);
    expect(n2!.x).toBeGreaterThan(400);
    expect(n3!.y).toBeGreaterThan(400);
    expect(n4!.x).toBeLessThan(100);
  });
});

describe('tracing the silhouette', () => {
  // Two touching parts (an "L") and a separate speck, which is dropped.
  const page = {
    regions: [
      { id: 'background', d: 'M0 0 H1024 V768 H0 Z', fillRule: 'nonzero', locked: false },
      { id: 'a', d: 'M200 200 H300 V600 H200 Z', fillRule: 'nonzero', locked: false },
      { id: 'b', d: 'M300 500 H700 V600 H300 Z', fillRule: 'nonzero', locked: true },
      { id: 'speck', d: 'M900 100 H910 V110 H900 Z', fillRule: 'nonzero', locked: false },
    ],
  } as unknown as ColoringPage;
  const edge = silhouette(prepareRegions(page), 1024, 768);

  it('runs clockwise round the biggest piece', () => {
    expect(signedArea(edge)).toBeGreaterThan(0);
    expect(edge.every((p) => p.x < 800)).toBe(true);
  });

  it('keeps the corners when cut down', () => {
    const dots = simplifyClosed(edge, 6, 40);
    expect(dots).toHaveLength(6);
    // Starts at the top, and the L's corners are all there (within a grid step or two).
    expect(dots[0]!.y).toBeLessThan(210);
    for (const corner of [
      { x: 200, y: 200 },
      { x: 700, y: 600 },
      { x: 300, y: 500 },
    ]) {
      expect(dots.some((d) => Math.abs(d.x - corner.x) <= 12 && Math.abs(d.y - corner.y) <= 12)).toBe(true);
    }
  });
});
