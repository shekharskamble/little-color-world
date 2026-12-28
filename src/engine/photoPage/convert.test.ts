import { validatePage } from '../../content/schema/validatePage';

import { components, type Mask, type RgbaImage } from './bitmap';
import { photoToPage } from './convert';
import { boundaryLoops } from './trace';

/** A white "photo" with dark rectangles drawn as outlines `t` pixels thick; `gaps` leave holes in the top side. */
function drawing(w: number, h: number, boxes: { x: number; y: number; w: number; h: number; gap?: number }[], t = 4): RgbaImage {
  const data = new Uint8Array(w * h * 4).fill(240);
  const ink = (x: number, y: number) => {
    const i = (y * w + x) * 4;
    data[i] = data[i + 1] = data[i + 2] = 40;
  };
  for (const b of boxes) {
    for (let y = b.y; y < b.y + b.h; y++) {
      for (let x = b.x; x < b.x + b.w; x++) {
        const edge = x < b.x + t || x >= b.x + b.w - t || y < b.y + t || y >= b.y + b.h - t;
        const inGap = b.gap !== undefined && y < b.y + t && x >= b.x + b.w / 2 && x < b.x + b.w / 2 + b.gap;
        if (edge && !inGap) ink(x, y);
      }
    }
  }
  return { width: w, height: h, data };
}

const meta = { id: 'my-test', title: 'Test', themeId: 'my-pages' };

describe('photoToPage', () => {
  it('makes one part per enclosed area and a locked line layer on top', () => {
    const img = drawing(300, 200, [{ x: 30, y: 30, w: 100, h: 100 }, { x: 170, y: 40, w: 100, h: 120 }]);
    const { page, stats } = photoToPage(img, meta, { workSize: 300 });
    expect(stats.regions).toBe(2);
    expect(page.regions).toHaveLength(3);
    expect(page.regions[2]).toMatchObject({ id: 'artwork', locked: true });
    expect(validatePage(page).ok).toBe(true);
  });

  it('closes a small gap so paint cannot leak, but leaves a wide opening open', () => {
    // gap 0.03 of 300 px closes openings up to about 9 px.
    const opts = { workSize: 300, gap: 0.03 };
    const small = photoToPage(drawing(300, 200, [{ x: 50, y: 50, w: 120, h: 100, gap: 6 }]), meta, opts);
    expect(small.stats.regions).toBe(1);
    const wide = photoToPage(drawing(300, 200, [{ x: 50, y: 50, w: 120, h: 100, gap: 40 }]), meta, opts);
    expect(wide.stats.regions).toBe(0);
  });

  it('evens out a shadow instead of turning it into line', () => {
    const img = drawing(300, 200, [{ x: 40, y: 40, w: 120, h: 110 }]);
    // A soft shadow: the sheet darkens steadily to 55% towards the right edge.
    for (let y = 0; y < 200; y++) {
      for (let x = 0; x < 300; x++) {
        const i = (y * 300 + x) * 4;
        const f = 1 - 0.45 * (x / 299);
        for (let c = 0; c < 3; c++) img.data[i + c] = Math.round(img.data[i + c]! * f);
      }
    }
    const { stats, lines } = photoToPage(img, meta, { workSize: 300 });
    expect(stats.regions).toBe(1);
    // The shadowed paper (right of the box) is not line.
    expect(lines.data[100 * 300 + 250]).toBe(0);
  });
});

describe('boundaryLoops', () => {
  it('gives an outer loop and a hole for a ring', () => {
    const w = 10;
    const m: Mask = { width: w, height: w, data: new Uint8Array(w * w) };
    for (let y = 2; y < 8; y++) for (let x = 2; x < 8; x++) m.data[y * w + x] = x < 4 || x > 5 || y < 4 || y > 5 ? 1 : 0;
    const loops = boundaryLoops(m);
    expect(loops).toHaveLength(2);
    expect(components(m, 4).count).toBe(1);
  });

  it('keeps two pixels that touch only at a corner as separate loops', () => {
    const m: Mask = { width: 4, height: 4, data: new Uint8Array(16) };
    m.data[1 * 4 + 1] = 1;
    m.data[2 * 4 + 2] = 1;
    expect(boundaryLoops(m)).toHaveLength(2);
  });
});
