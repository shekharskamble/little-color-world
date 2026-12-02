import { prepareRegions } from '../coloring/hitTest';
import type { ColoringPage } from '../../content/schema/page';
import { replay, REVEAL_DONE, revealCells, revealed, rub } from './reveal';

const page = {
  regions: [
    { id: 'background', d: 'M0 0 H1024 V768 H0 Z', fillRule: 'nonzero', locked: false },
    { id: 'box', d: 'M100 100 H500 V300 H100 Z', fillRule: 'nonzero', locked: false },
  ],
} as unknown as ColoringPage;

describe('magic reveal', () => {
  const cells = revealCells(prepareRegions(page), 1024, 768);

  it('counts only the drawing, not the background', () => {
    expect(cells.length).toBeGreaterThan(0);
    expect(cells.every((c) => c.x > 100 && c.x < 500 && c.y > 100 && c.y < 300)).toBe(true);
  });

  it('uncovers the cells a rub passes over, and nothing twice', () => {
    const none = cells.map(() => false);
    const once = rub(cells, none, { x: 100, y: 200 }, { x: 500, y: 200 });
    expect(revealed(once, cells.length)).toBeGreaterThan(0.4);
    expect(revealed(none, cells.length)).toBe(0);
    // Rubbing the same place again changes nothing (same array back).
    expect(rub(cells, once, { x: 100, y: 200 }, { x: 500, y: 200 })).toBe(once);
  });

  it('is done after a few sweeps across the drawing', () => {
    let state: readonly boolean[] = cells.map(() => false);
    for (const y of [120, 200, 280]) state = rub(cells, state, { x: 90, y }, { x: 510, y });
    expect(revealed(state, cells.length)).toBeGreaterThanOrEqual(REVEAL_DONE);
  });

  it('a rub far from the drawing uncovers nothing', () => {
    const none = cells.map(() => false);
    expect(rub(cells, none, { x: 800, y: 600 }, { x: 900, y: 700 })).toBe(none);
  });

  it('replays saved rubs to the same uncovered cells', () => {
    const live = rub(cells, rub(cells, cells.map(() => false), { x: 100, y: 120 }, { x: 300, y: 120 }), { x: 300, y: 120 }, { x: 300, y: 280 });
    expect(replay(cells, [[100, 120, 300, 120, 300, 280]])).toEqual(live);
    expect(revealed(replay(cells, []), cells.length)).toBe(0);
  });
});
