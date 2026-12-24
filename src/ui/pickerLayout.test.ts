import { COMPACT_GAP, COMPACT_PAD_TOP, PICKER_GAP, PICKER_PAD_TOP, pickerCardSize } from './pickerLayout';

/** The pickers' grid area (screen minus safe area, padding and header) on landscape iPads, in points. */
const IPADS = {
  'iPad Pro 13"': { w: 1328, h: 860 },
  'iPad Pro 11" / Air 11"': { w: 1162, h: 690 },
  'iPad 10.9" (10th gen)': { w: 1132, h: 660 },
  'iPad 10.2" (9th gen)': { w: 1032, h: 650 },
  'iPad mini': { w: 1085, h: 600 },
};

/** How much of the fourth row shows, as a share of a row. */
function peek(h: number, row: number): number {
  return (h - PICKER_PAD_TOP - 3 * (row + PICKER_GAP)) / row;
}

describe('pickerCardSize', () => {
  describe.each(Object.entries(IPADS))('%s', (_, { w, h }) => {
    it.each([
      ['plain pickers', 0.27, false],
      ['theme cards with name pills', 0.27, true],
    ] as const)('%s show three full rows and a strip of the fourth', (_, share, labeled) => {
      const { width, height } = pickerCardSize(w, h, share, labeled);
      expect(peek(h, height)).toBeGreaterThanOrEqual(0.25);
      expect(peek(h, height)).toBeLessThan(0.6);
      // Never flatter than 1.8:1 (2.2:1 for theme cards), never wider than the share, and always three across.
      expect(width / (height - (labeled ? 23 : 0))).toBeLessThanOrEqual((labeled ? 2.2 : 1.8) + 1e-9);
      expect(width).toBeLessThanOrEqual(w * share + 1e-9);
      expect(4 * width + 3 * PICKER_GAP).toBeGreaterThan(w);
      expect(3 * width + 2 * PICKER_GAP).toBeLessThanOrEqual(w);
    });
  });

  it('keeps the usual 4:3 cards when there is room', () => {
    const { width, height } = pickerCardSize(1000, 2000, 0.27, false);
    expect(height).toBeCloseTo(width * 0.75);
    expect(width).toBeCloseTo(270);
  });

  it('is zero before the grid is measured', () => {
    expect(pickerCardSize(0, 0, 0.27, true).width).toBe(0);
  });
});

/** Phones in landscape: the grid area under the header (screen minus safe area, compact padding and header), points. */
const PHONES = {
  'iPhone 17 Pro Max': { w: 800, h: 330 },
  'iPhone 17 Pro': { w: 730, h: 300 },
  'iPhone 16e': { w: 700, h: 280 },
  'iPhone SE': { w: 647, h: 290 },
  'iPhone SE (Display Zoom)': { w: 548, h: 250 },
};

describe('pickerCardSize, compact (phones)', () => {
  describe.each(Object.entries(PHONES))('%s', (_, { w, h }) => {
    it.each([
      ['plain pickers', false],
      ['theme cards with name pills', true],
    ] as const)('%s show full rows and a strip of the next, three across', (_, labeled) => {
      const { width, height } = pickerCardSize(w, h, 0.27, labeled, true);
      const rows = (h - COMPACT_PAD_TOP) / (height + COMPACT_GAP);
      expect(rows).toBeGreaterThanOrEqual(1.25);
      expect(rows % 1).toBeGreaterThanOrEqual(0.25 - 1e-9);
      expect(rows % 1).toBeLessThanOrEqual(0.7 + 1e-9);
      expect(4 * width + 3 * COMPACT_GAP).toBeGreaterThan(w);
      expect(3 * width + 2 * COMPACT_GAP).toBeLessThanOrEqual(w);
      // Still a picture a child can see: at least 70 points tall (73 on the smallest, an SE with Display Zoom).
      expect(height - (labeled ? 14 : 0)).toBeGreaterThanOrEqual(70);
    });
  });

  it('leaves the iPad sizes alone when not compact', () => {
    expect(pickerCardSize(1328, 860, 0.27, true)).toEqual(pickerCardSize(1328, 860, 0.27, true, false));
  });
});
