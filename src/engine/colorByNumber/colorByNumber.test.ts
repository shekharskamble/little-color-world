import type { NumberItem } from '../../content/schema/number';
import { ColoringPage } from '../../content/schema/page';
import { validateNumberItem } from '../../content/schema/validateNumberItem';
import { prepareRegions } from '../coloring/hitTest';
import { displayFills, isNumberPictureDone, labelPoints, labelsToSave, mixWithWhite, referenceFills, savedLabels } from './colorByNumber';

// A 400×300 page: a big square with a small square drawn on top of its left half, a tiny dot, and a locked outline.
const page = ColoringPage.parse({
  schemaVersion: 1,
  id: 'test-number',
  version: 1,
  themeId: 'test',
  title: 'Test',
  ageBand: '4-5',
  viewBox: [0, 0, 400, 300],
  regions: [
    { id: 'big', d: 'M0 0 H400 V300 H0 Z' },
    { id: 'left', d: 'M20 20 H180 V280 H20 Z' },
    { id: 'dot', d: 'M300 140 H310 V150 H300 Z' },
    { id: 'line', d: 'M0 0 H400 V2 H0 Z', locked: true },
  ],
  outline: [{ d: 'M0 0 H400', strokeWidth: 4 }],
});

const parts = { big: 1, left: 2 };
const item: NumberItem = {
  schemaVersion: 1,
  id: 'number-test',
  version: 1,
  order: 1,
  pageId: 'test-number',
  palette: ['#FF0000', '#0000FF'],
  parts,
  preset: { dot: '#00FF00' },
  labels: labelsToSave(labelPoints(prepareRegions(page), { parts })),
};

describe('labelPoints', () => {
  const labels = labelPoints(prepareRegions(page), item);

  it('puts a covered part’s number where it shows, away from the part above it', () => {
    const big = labels.get('big')!;
    // The roomy visible spot of "big" is right of "left": not inside it and not near its edge.
    expect(big.x).toBeGreaterThan(180 + big.r - 1);
    expect(big.r).toBeGreaterThan(50);
  });

  it('centres a number in a plain rectangle', () => {
    const left = labels.get('left')!;
    expect(left.x).toBeCloseTo(100, -1);
    expect(left.r).toBeGreaterThan(70);
  });

  it('places only numbered parts', () => {
    expect(labels.has('dot')).toBe(false);
  });
});

describe('fills', () => {
  it('reference has every part in its colour', () => {
    expect(referenceFills(item)).toEqual({
      dot: { type: 'solid', color: '#00FF00' },
      big: { type: 'solid', color: '#FF0000' },
      left: { type: 'solid', color: '#0000FF' },
    });
  });

  it('tints the unfilled parts of the picked number, and the child’s fills win', () => {
    const shown = displayFills(item, { big: { type: 'solid', color: '#0000FF' } }, 2);
    expect(shown.left).toEqual({ type: 'solid', color: mixWithWhite('#0000FF', 0.72) });
    expect(shown.big).toEqual({ type: 'solid', color: '#0000FF' });
    expect(shown.dot).toEqual({ type: 'solid', color: '#00FF00' });
  });

  it('finishes when every numbered part is filled, in any colour', () => {
    expect(isNumberPictureDone(item, { big: { type: 'solid', color: '#0000FF' } })).toBe(false);
    expect(isNumberPictureDone(item, { big: { type: 'solid', color: '#0000FF' }, left: { type: 'solid', color: '#0000FF' } })).toBe(true);
  });

  it('mixes towards white', () => {
    expect(mixWithWhite('#000000', 0.5)).toBe('#808080');
    expect(mixWithWhite('#FF0000', 1)).toBe('#ffffff');
  });
});

describe('saved number spots', () => {
  it('round-trip to the computed spots', () => {
    const computed = labelPoints(prepareRegions(page), item);
    for (const [id, l] of savedLabels(item)) {
      expect(l.x).toBeCloseTo(computed.get(id)!.x, 0);
      expect(l.r).toBeCloseTo(computed.get(id)!.r, 0);
    }
  });
});

describe('validateNumberItem', () => {
  it('accepts a complete item', () => {
    expect(validateNumberItem(item, page).issues).toEqual([]);
  });

  it('rejects a missing or out-of-date number spot', () => {
    const r = validateNumberItem({ ...item, labels: { big: item.labels.big! } }, page);
    expect(r.issues.map((i) => i.message).join('\n')).toMatch(/Number spot for "left" is missing or out of date/);
  });

  it('needs every part numbered or preset, and every colour used', () => {
    const r = validateNumberItem({ ...item, palette: ['#FF0000', '#0000FF', '#FFFF00'], parts: { big: 1 } }, page);
    expect(r.ok).toBe(false);
    const messages = r.issues.map((i) => i.message).join('\n');
    expect(messages).toMatch(/"left" has no number/);
    expect(messages).toMatch(/Number 2 is not used/);
  });

  it('rejects a number on a part too small for it, and unknown or locked parts', () => {
    const r = validateNumberItem({ ...item, parts: { big: 1, left: 2, dot: 1, line: 2 }, preset: {} }, page);
    const messages = r.issues.map((i) => i.message).join('\n');
    expect(messages).toMatch(/"dot" is too small/);
    expect(messages).toMatch(/"line" is not a colourable part/);
  });
});
