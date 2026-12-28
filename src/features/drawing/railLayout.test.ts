import { BUTTON_D, DONE_D, fitScale, railLayout, railRows, RING_GROW } from './railLayout';

/** The rail's content height for a layout, as the screen lays it out. */
function contentHeight(panelPad: number, lip: number, columns: number, scale: number): number {
  const rows = railRows(columns);
  return rows * (BUTTON_D * scale + RING_GROW) + 2 * (4 + 16) + 2 * 10 + 4 * panelPad + 2 * lip + DONE_D * scale;
}

describe('Draw rail layout', () => {
  it('counts rows: ten in one column, six in two', () => {
    expect(railRows(1)).toBe(10);
    expect(railRows(2)).toBe(6);
  });

  it('fits exactly: the scaled content is the panel height', () => {
    const k = fitScale(880, 10, 12, 8);
    expect(contentHeight(12, 8, 1, k)).toBeCloseTo(880, 5);
  });

  it('keeps one column on a 13-inch iPad and never grows past full size', () => {
    expect(railLayout(2000, 1, 12, 8)).toEqual({ columns: 1, scale: 1 });
    expect(railLayout(880, 1, 12, 8).columns).toBe(1);
  });

  it('switches to two columns on an iPad mini, with buttons still at least 44 pt', () => {
    const l = railLayout(585, 1, 12, 8);
    expect(l.columns).toBe(2);
    expect(BUTTON_D * l.scale).toBeGreaterThanOrEqual(44);
    expect(contentHeight(12, 8, 2, l.scale)).toBeLessThanOrEqual(585 + 1e-6);
  });
});
