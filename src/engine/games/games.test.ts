import { dealMemory, dropTarget, flipMemory, isMemoryDone, memoryGrid, pick, pieceCell, settleMemory, shadowRound, shuffle, snapsHome } from './games';

/** A repeatable "random" for tests. */
function seeded(seed: number) {
  let s = seed;
  return () => {
    s = (s * 1664525 + 1013904223) % 4294967296;
    return s / 4294967296;
  };
}

describe('picking and shuffling', () => {
  it('keeps every item once', () => {
    expect(shuffle([1, 2, 3, 4, 5], seeded(1)).sort()).toEqual([1, 2, 3, 4, 5]);
    const picked = pick(['a', 'b', 'c', 'd'], 3, seeded(2));
    expect(new Set(picked).size).toBe(3);
  });
});

describe('Shadow Match', () => {
  it('deals the same pictures as shadows and cards, cards out of order', () => {
    for (let seed = 1; seed < 20; seed++) {
      const { shadows, cards } = shadowRound(['a', 'b', 'c', 'd', 'e'], 3, seeded(seed));
      expect([...cards].sort()).toEqual([...shadows].sort());
      expect(cards.some((c, i) => c === shadows[i])).toBe(false);
    }
  });

  it('finds the shadow a card is dropped on, with some slack', () => {
    const slots = [
      { x: 0, y: 0, width: 100, height: 100 },
      { x: 150, y: 0, width: 100, height: 100 },
    ];
    expect(dropTarget(slots, { x: 50, y: 50 })).toBe(0);
    expect(dropTarget(slots, { x: 260, y: 50 }, 20)).toBe(1);
    expect(dropTarget(slots, { x: 125, y: 300 }, 20)).toBe(-1);
  });
});

describe('Memory Pairs', () => {
  const deal = () => dealMemory(['a', 'b', 'c'], 3, seeded(7));
  const where = (s: ReturnType<typeof deal>, p: string) => s.cards.flatMap((c, i) => (c.picture === p ? [i] : []));

  it('deals two of each picture, face down', () => {
    const s = deal();
    expect(s.cards).toHaveLength(6);
    expect(where(s, 'a')).toHaveLength(2);
    expect(s.open).toEqual([]);
  });

  it('matches a pair and keeps it face up', () => {
    const s0 = deal();
    const [a1, a2] = where(s0, 'a') as [number, number];
    const s = flipMemory(flipMemory(s0, a1), a2);
    expect(s.cards[a1]!.matched && s.cards[a2]!.matched).toBe(true);
    expect(s.open).toEqual([]);
  });

  it('a wrong pair stays open until settled, and a third tap waits', () => {
    const s0 = deal();
    const [a] = where(s0, 'a') as [number];
    const [b] = where(s0, 'b') as [number];
    const [c] = where(s0, 'c') as [number];
    const s = flipMemory(flipMemory(s0, a), b);
    expect(s.open).toEqual([a, b]);
    expect(flipMemory(s, c)).toBe(s);
    expect(settleMemory(s).open).toEqual([]);
  });

  it('is done when every pair is found', () => {
    let s = deal();
    for (const p of ['a', 'b', 'c']) {
      const [x, y] = where(s, p) as [number, number];
      s = flipMemory(flipMemory(s, x), y);
    }
    expect(isMemoryDone(s)).toBe(true);
  });

  it('lays the cards out as big as they fit on the iPad', () => {
    // The play area on an 11" iPad in landscape, 24-point gaps, cards 0.85 wide per tall.
    const [w, h] = [1316, 760];
    expect(memoryGrid(8, w, h, 24, 0.85)).toMatchObject({ cols: 4, rows: 2 });
    expect(memoryGrid(12, w, h, 24, 0.85)).toMatchObject({ cols: 6, rows: 2 });
    for (const n of [8, 12, 16]) {
      const g = memoryGrid(n, w, h, 24, 0.85);
      expect(g.cols * g.rows).toBe(n);
      // Fits in both directions.
      expect(g.cols * g.cardW + 24 * (g.cols + 1)).toBeLessThanOrEqual(w + 1e-6);
      expect(g.rows * (g.cardW / 0.85) + 24 * (g.rows + 1)).toBeLessThanOrEqual(h + 1e-6);
      expect(g.cardW).toBeGreaterThan(100);
    }
  });

  it('gives nothing before the area is measured', () => {
    expect(memoryGrid(8, 0, 0, 24, 0.85).cardW).toBe(0);
  });
});

describe('Picture Puzzle', () => {
  const board = { x: 100, y: 50, width: 600, height: 400 };

  it('lays pieces out row by row', () => {
    expect(pieceCell(board, 6, 0)).toEqual({ x: 100, y: 50, width: 200, height: 200 });
    expect(pieceCell(board, 6, 4)).toEqual({ x: 300, y: 250, width: 200, height: 200 });
    expect(pieceCell(board, 9, 8).x).toBeCloseTo(500);
  });

  it('snaps a piece dropped near its cell, not one dropped next door', () => {
    const cell = pieceCell(board, 4, 3);
    expect(snapsHome(cell, { x: cell.x + cell.width / 2 + 40, y: cell.y + cell.height / 2 - 30 })).toBe(true);
    expect(snapsHome(cell, { x: cell.x - cell.width / 2, y: cell.y + cell.height / 2 })).toBe(false);
  });
});
