import type { Stroke } from '../coloring/history';

import { drawingToPage } from './drawingPage';
import { fingerToShape, SHAPE_DEFAULT_R, SHAPE_MAX_R, SHAPES, shapeStroke } from './shapes';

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
    const drag: Stroke = { ...base, points: [500, 400, 560, 400, 650, 400] };
    expect(Math.round(fingerToShape('circle', drag).points[1]!)).toBe(250);
    // Dragged out to 150, then back to 80: it shrinks with the finger.
    const back: Stroke = { ...base, points: [500, 400, 560, 400, 650, 400, 580, 400] };
    expect(Math.round(fingerToShape('circle', back).points[1]!)).toBe(320);
    // Dragged out and right back to the start: the smallest size, not the medium tap size.
    const home: Stroke = { ...base, points: [500, 400, 650, 400, 502, 400] };
    expect(Math.round(fingerToShape('circle', home).points[1]!)).toBe(360);
    const huge: Stroke = { ...base, points: [500, 400, 500, 1400] };
    expect(Math.round(fingerToShape('circle', huge).points[1]!)).toBe(400 - SHAPE_MAX_R);
  });

  it('turns a circle and a triangle drawn together into their insides, the overlap, and the paper', () => {
    const circle = shapeStroke('circle', 450, 384, 160, base);
    const triangle = shapeStroke('triangle', 600, 384, 160, base);
    // Circle only, triangle only, the overlap, and the paper.
    expect(drawingToPage([circle, triangle], 'drawing-test').stats.regions).toBe(4);
  });
});
