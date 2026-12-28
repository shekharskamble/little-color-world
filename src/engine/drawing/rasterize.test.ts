import { validatePage } from '../../content/schema/validatePage';
import type { Stroke } from '../coloring/history';
import { linesToPage } from '../photoPage/convert';

import { gapBridges } from './bridge';
import { drawingToPage, hasInk } from './drawingPage';
import { rasterizeStrokes } from './rasterize';

const VIEW = [0, 0, 1024, 768] as const;
const pen = (points: number[], width = 24): Stroke => ({ regionId: 'paper', color: '#1E1B2E', width, points });

/** A closed loop through the given corners, as one stroke. */
const loop = (pts: [number, number][]): Stroke => pen([...pts, pts[0]!].flat());

describe('rasterizeStrokes', () => {
  it('draws a stroke as wide as the pen, in mask pixels', () => {
    const m = rasterizeStrokes([pen([100, 400, 900, 400], 40)], VIEW, 1024);
    expect(m.width).toBe(1024);
    expect(m.height).toBe(768);
    // 40 units wide at scale 1: on at the centre and 15 above, off 25 above.
    expect(m.data[400 * 1024 + 500]).toBe(1);
    expect(m.data[385 * 1024 + 500]).toBe(1);
    expect(m.data[375 * 1024 + 500]).toBe(0);
  });

  it('lets an eraser stroke clear the line again', () => {
    const erase: Stroke = { ...pen([400, 300, 400, 500], 80), erase: true };
    const m = rasterizeStrokes([pen([100, 400, 900, 400], 40), erase], VIEW, 1024);
    expect(m.data[400 * 1024 + 400]).toBe(0);
    expect(m.data[400 * 1024 + 700]).toBe(1);
  });

  it('draws a single tap as a dot', () => {
    const m = rasterizeStrokes([pen([512, 384], 30)], VIEW, 1024);
    expect(m.data[384 * 1024 + 512]).toBe(1);
  });
});

describe('a drawing becomes a page', () => {
  it('makes the inside of a drawn shape a part, and the paper round it another', () => {
    const square = loop([[300, 200], [700, 200], [700, 600], [300, 600]]);
    const { page, stats } = linesToPage(rasterizeStrokes([square], VIEW, 800), { id: 'drawing-test', title: 'My drawing', themeId: 'drawings' });
    expect(stats.regions).toBe(2);
    expect(page.regions.at(-1)).toMatchObject({ id: 'artwork', locked: true });
    expect(validatePage(page).ok).toBe(true);
  });

  it('closes a small gap a toddler leaves, so the shape still fills', () => {
    // The square's last side stops 10 units short of where it started.
    const open = pen([300, 210, 300, 200, 700, 200, 700, 600, 300, 600, 300, 220]);
    const { stats } = linesToPage(rasterizeStrokes([open], VIEW, 800), { id: 'drawing-test', title: 'My drawing', themeId: 'drawings' });
    expect(stats.regions).toBe(2);
  });
});

describe('drawingToPage', () => {
  it('turns a drawn circle into its inside and the paper round it', () => {
    const circle: Stroke = pen(Array.from({ length: 41 }, (_, i) => [512 + 200 * Math.cos((i / 40) * 2 * Math.PI), 384 + 200 * Math.sin((i / 40) * 2 * Math.PI)]).flat().map(Math.round));
    expect(hasInk([circle])).toBe(true);
    expect(hasInk([{ ...circle, erase: true }])).toBe(false);
    const { page, stats } = drawingToPage([circle], 'drawing-test');
    expect(stats.regions).toBe(2);
    expect(page.themeId).toBe('drawings');
    expect(validatePage(page).ok).toBe(true);
  });
});

describe('drawingToPage gaps', () => {
  it('closes a gap of about 20 units, as a toddler leaves between a wall and the roof', () => {
    const open = pen([300, 220, 300, 200, 700, 200, 700, 600, 300, 600, 300, 222 + 18]);
    const { stats } = drawingToPage([open], 'drawing-test');
    expect(stats.regions).toBe(2);
  });
});

describe('gap bridges', () => {
  it('leaves a zigzag exactly as drawn: no ink fills its corners', () => {
    const zigzag = pen([200, 600, 400, 200, 450, 560, 650, 160], 24);
    const { lines } = drawingToPage([zigzag], 'drawing-test');
    // 1000 px for 1024 units: the point just inside the first V's opening (x≈410, y≈300) stays paper.
    const scale = 1000 / 1024;
    const at = (x: number, y: number) => lines.data[Math.round(y * scale) * lines.width + Math.round(x * scale)];
    expect(at(400, 200)).toBe(1); // the corner itself is ink
    expect(at(390, 259)).toBe(0); // 60 units down the middle of the V, 18 from each line's centre (the old closing filled it)
  });

  it('bridges an end that stops short of another line, and only that', () => {
    const roof = pen([200, 300, 800, 300]);
    const wall = pen([500, 600, 500, 330]); // stops 30 units below the roof's centre line, 6 units edge to edge
    expect(gapBridges([roof, wall], 26)).toHaveLength(1);
    expect(gapBridges([roof, pen([500, 600, 500, 250])], 26)).toHaveLength(0); // already crosses
  });
});
