import { dist } from '../geometry/path';
import { smoothClosed, splitClosed, strokeCount, strokeToPath } from './pictureStrokes';

const square = [
  { x: 0, y: 0 },
  { x: 400, y: 0 },
  { x: 400, y: 400 },
  { x: 0, y: 400 },
];
const length = (pts: { x: number; y: number }[]) => pts.slice(1).reduce((s, p, i) => s + dist(pts[i]!, p), 0);

describe('picture strokes', () => {
  it('splits an outline into joined strokes of equal length that go all the way round', () => {
    const strokes = splitClosed(square, 4);
    expect(strokes).toHaveLength(4);
    strokes.forEach((s) => expect(length(s)).toBeCloseTo(400));
    strokes.forEach((s, i) => expect(s[0]).toEqual(strokes[(i + 3) % 4]![strokes[(i + 3) % 4]!.length - 1]));
    expect(strokes[0]![0]).toEqual({ x: 0, y: 0 });
  });

  it('rounds corners without moving the shape away', () => {
    const smooth = smoothClosed(square, 2);
    expect(smooth.length).toBe(16);
    expect(smooth.every((p) => p.x >= 0 && p.x <= 400 && p.y >= 0 && p.y <= 400)).toBe(true);
  });

  it('gives longer outlines more strokes, 2 to 5', () => {
    expect(strokeCount(600)).toBe(2);
    expect(strokeCount(2100)).toBe(3);
    expect(strokeCount(9000)).toBe(5);
  });

  it('writes path data', () => {
    expect(strokeToPath([{ x: 1.04, y: 2 }, { x: 3, y: 4.56 }])).toBe('M1 2 L3 4.6');
  });
});
