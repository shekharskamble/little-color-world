import { flattenPath } from '../geometry/path';
import { PUZZLE_SIZES, puzzleBoardWidth } from './games';
import { jigsawEdges, KNOB, KNOB_ROOM, pieceSides, piecePath } from './jigsaw';

let seed = 7;
const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

function bounds(d: string) {
  const pts = flattenPath(d, 2).flatMap((s) => s.points);
  return {
    minX: Math.min(...pts.map((p) => p.x)),
    maxX: Math.max(...pts.map((p) => p.x)),
    minY: Math.min(...pts.map((p) => p.y)),
    maxY: Math.max(...pts.map((p) => p.y)),
  };
}

describe('jigsaw pieces', () => {
  it.each([
    [2, 2],
    [2, 3],
    [3, 3],
  ])('%i × %i: outer edges are straight, every inner edge is a knob on one side and a hole on the other', (rows, cols) => {
    const edges = jigsawEdges(rows, cols, random);
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const s = pieceSides(edges, rows, cols, r, c);
        if (r === 0) expect(s.top).toBe(0);
        if (c === 0) expect(s.left).toBe(0);
        if (r === rows - 1) expect(s.bottom).toBe(0);
        if (c === cols - 1) expect(s.right).toBe(0);
        if (c < cols - 1) expect(pieceSides(edges, rows, cols, r, c + 1).left).toBe(-s.right);
        if (r < rows - 1) expect(pieceSides(edges, rows, cols, r + 1, c).top).toBe(-s.bottom);
      }
    }
  });

  it('draws knobs out past the cell and holes into it, inside the drawing room', () => {
    const w = 200;
    const h = 150;
    const room = KNOB_ROOM * h;
    const reach = KNOB * h;
    const out = bounds(piecePath({ top: 1, right: 1, bottom: 1, left: 1 }, w, h));
    expect(out.minX).toBeCloseTo(room - reach, 0);
    expect(out.maxX).toBeCloseTo(room + w + reach, 0);
    expect(out.minY).toBeGreaterThanOrEqual(0);
    expect(out.maxY).toBeLessThanOrEqual(h + 2 * room);
    const holes = bounds(piecePath({ top: -1, right: -1, bottom: -1, left: -1 }, w, h));
    // The corners still reach the cell's edges; the holes only bite inward.
    expect(holes.minX).toBeCloseTo(room, 0);
    expect(holes.maxY).toBeCloseTo(room + h, 0);
  });

  it('a straight-edged piece is just its cell', () => {
    const b = bounds(piecePath({ top: 0, right: 0, bottom: 0, left: 0 }, 100, 80));
    const room = KNOB_ROOM * 80;
    expect(b.minX).toBeCloseTo(room, 1);
    expect(b.maxX).toBeCloseTo(room + 100, 1);
    expect(b.minY).toBeCloseTo(room, 1);
    expect(b.maxY).toBeCloseTo(room + 80, 1);
  });
});

describe('puzzleBoardWidth', () => {
  const o = { pad: 24, trayGap: 12, share: 0.52, aspect: 4 / 3, knob: KNOB };
  // Play areas (the white card), points: iPad Pro 13", iPad mini, iPhone 17 Pro, iPhone SE.
  const AREAS = { 'iPad Pro 13"': [1316, 900], 'iPad mini': [1060, 600], 'iPhone 17 Pro': [690, 360], 'iPhone SE': [560, 345] } as const;
  describe.each(Object.entries(AREAS))('%s', (_, [w, h]) => {
    it.each([4, 6, 9] as const)('%i pieces: every waiting piece has its own spot beside the board', (size) => {
      const board = puzzleBoardWidth(w, h, size, o);
      const { rows, cols } = PUZZLE_SIZES[size];
      const pw = board / cols;
      const ph = board / o.aspect / rows;
      const knob = KNOB * Math.min(pw, ph);
      const gap = o.trayGap + knob;
      const trayW = w - (o.pad + board + o.pad + knob) - o.pad;
      const across = Math.max(1, Math.min(size, Math.floor((trayW + gap) / (pw + gap))));
      const down = Math.ceil(size / across);
      expect(down * ph + (down - 1) * gap).toBeLessThanOrEqual(h - o.pad * 2 + 1e-9);
      expect(board).toBeGreaterThan(0);
    });
  });
});
