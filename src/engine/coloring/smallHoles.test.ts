import type { ColoringPage } from '../../content/schema/page';
import { validatePage } from '../../content/schema/validatePage';

import { closeSmallHoles, openSmallHoles } from './smallHoles';

const square = (x: number, y: number, s: number) => `M${x} ${y} L${x + s} ${y} L${x + s} ${y + s} L${x} ${y + s} Z`;

/** A page with one big part, lines round it, an eye (a solid disc-ish square) with a shine, and two spaces. */
function page(): ColoringPage {
  return {
    schemaVersion: 1,
    id: 'test-page',
    version: 3,
    themeId: 'animals',
    title: 'Test',
    ageBand: '4-5',
    viewBox: [0, 0, 1024, 768],
    background: '#FFFFFF',
    outlineColor: '#1E1B2E',
    regions: [
      { id: 'part-1', d: square(100, 100, 400), fillRule: 'nonzero', locked: false },
      {
        id: 'small-hole',
        // A 6×6 space between lines, a 1×1 speck, and a 3×3 shine inside the eye.
        d: [square(600, 100, 6), square(620, 100, 1), square(704, 304, 3)].join(' '),
        fillRule: 'nonzero',
        defaultFill: { type: 'solid', color: '#FFFFFF' },
        locked: true,
      },
      {
        id: 'artwork',
        // The line network round everything, and the eye: a solid 12×12 square.
        d: ['M50 50 L950 50 L950 700 L50 700 Z', square(700, 300, 12)].join(' '),
        fillRule: 'evenodd',
        defaultFill: { type: 'solid', color: '#1E1B2E' },
        locked: true,
      },
    ],
    outline: [],
  };
}

describe('openSmallHoles', () => {
  it('turns a space between lines into a tiny part, keeps the speck and the eye shine white', () => {
    const { page: out, opened, kept } = openSmallHoles(page());
    expect(opened).toBe(1);
    expect(kept).toBe(2);
    expect(out.regions.map((r) => r.id)).toEqual(['part-1', 'tiny-1', 'small-hole', 'artwork']);
    const tiny = out.regions[1]!;
    expect(tiny).toMatchObject({ locked: false, small: true });
    expect(tiny.d).toBe(square(600, 100, 6));
    expect(out.regions[2]!.d.split(' M').length).toBe(2); // the speck and the shine
    expect(out.regions[2]!.d).toContain(square(620, 100, 1).slice(1));
    expect(out.regions[2]!.d).toContain(square(704, 304, 3).slice(1));
  });

  it('gives a page that validates, and leaves an opened page alone', () => {
    const { page: out } = openSmallHoles(page());
    const v = validatePage(out);
    expect(v.issues.filter((i) => i.severity === 'error')).toEqual([]);
    expect(v.ok).toBe(true);
    expect(openSmallHoles(out).opened).toBe(0);
  });

  it('folds tiny parts back for older apps', () => {
    const closed = closeSmallHoles(openSmallHoles(page()).page);
    expect(closed.regions.map((r) => r.id)).toEqual(['part-1', 'small-hole', 'artwork']);
    expect(closed.regions[1]).toMatchObject({ locked: true });
    expect(closed.regions[1]!.d).toContain(square(600, 100, 6));
  });
});
