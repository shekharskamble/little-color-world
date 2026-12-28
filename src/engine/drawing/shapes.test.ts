import type { Stroke } from '../coloring/history';

import { drawingToPage } from './drawingPage';
import { fingerToShape, SHAPE_DEFAULT_R, SHAPE_MAX_R, SHAPE_MIN_R, SHAPES, shapeStroke } from './shapes';

const base = { regionId: 'paper', color: '#1E1B2E', width: 22 };

describe('shapes', () => {
  it.each(SHAPES)('a %s closes into one part to colour, with the paper round it', (shape) => {
    const { stats } = drawingToPage([shapeStroke(shape, 512, 384, 200, base)], 'drawing-test');
    // The inside and the paper outside (a star or heart has no extra pockets).
    expect(stats.regions).toBe(2);
  });

  it('keeps a square sharp: its points are close together, corner included', () => {
    const s = shapeStroke('square', 0, 0, 100, base);
    const pts: [number, number][] = [];
    for (let i = 0; i < s.points.length; i += 2) pts.push([s.points[i]!, s.points[i + 1]!]);
    expect(pts.some(([x, y]) => x === -82 && y === -82)).toBe(true);
    for (let i = 1; i < pts.length; i++) expect(Math.hypot(pts[i]![0] - pts[i - 1]![0], pts[i]![1] - pts[i - 1]![1])).toBeLessThanOrEqual(4.01);
  });

  it('places a medium shape on a tap, and sizes it by the drag', () => {
    const tap: Stroke = { ...base, points: [500, 400, 503, 402] };
    const placed = fingerToShape('circle', tap);
    expect(Math.round(placed.points[1]!)).toBe(400 - SHAPE_DEFAULT_R);
    // The size follows the average of the last three points: here 120, 150 and 180 from the centre.
    const drag: Stroke = { ...base, points: [500, 400, 620, 400, 650, 400, 680, 400] };
    expect(Math.round(fingerToShape('circle', drag).points[1]!)).toBe(250);
    // Dragged out, then back: it shrinks with the finger.
    const back: Stroke = { ...base, points: [500, 400, 650, 400, 590, 400, 580, 400, 570, 400] };
    expect(Math.round(fingerToShape('circle', back).points[1]!)).toBe(320);
    // Dragged out and right back to the start: the smallest size, not the medium tap size.
    const home: Stroke = { ...base, points: [500, 400, 650, 400, 502, 400, 501, 400, 500, 401] };
    expect(Math.round(fingerToShape('circle', home).points[1]!)).toBe(400 - SHAPE_MIN_R);
    const huge: Stroke = { ...base, points: [500, 400, 500, 1400] };
    expect(Math.round(fingerToShape('circle', huge).points[1]!)).toBe(400 - SHAPE_MAX_R);
  });

  it('never jumps while the finger is down: it starts small and grows step by step', () => {
    // The live shape (finger still down) as the finger moves out 4 units at a time, with a little sideways wobble.
    const points = [500, 400];
    const sizes: number[] = [];
    for (let k = 1; k <= 60; k++) {
      points.push(500 + 4 * k, 400 + (k % 2 === 0 ? 3 : -3));
      const live = fingerToShape('circle', { ...base, points: [...points] }, false);
      sizes.push(400 - live.points[1]!);
    }
    expect(sizes[0]).toBe(SHAPE_MIN_R);
    for (let i = 1; i < sizes.length; i++) {
      expect(sizes[i]!).toBeGreaterThanOrEqual(sizes[i - 1]! - 0.2);
      expect(sizes[i]! - sizes[i - 1]!).toBeLessThanOrEqual(5);
    }
    // A press that has not moved yet shows the smallest size, not the tap's medium one.
    expect(400 - fingerToShape('circle', { ...base, points: [500, 400, 502, 401] }, false).points[1]!).toBe(SHAPE_MIN_R);
  });

  it('turns a circle and a triangle drawn together into their insides, the overlap, and the paper', () => {
    const circle = shapeStroke('circle', 450, 384, 160, base);
    const triangle = shapeStroke('triangle', 600, 384, 160, base);
    // Circle only, triangle only, the overlap, and the paper.
    expect(drawingToPage([circle, triangle], 'drawing-test').stats.regions).toBe(4);
  });
});
