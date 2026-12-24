/**
 * Jigsaw-shaped puzzle pieces (owner 2026-12-24: "make the cards in puzzle shape", iPad and iPhone). Each edge between
 * two pieces gets a round knob on one side and the matching hole on the other; the puzzle's outer edges stay straight.
 * Pure, so the shapes are tested.
 */

/** +1: the knob points down (from the piece above into the one below) or right; -1: up or left. */
export type JigsawEdges = { horizontal: number[][]; vertical: number[][] };

/** How far a knob reaches past its edge, as a share of the piece's shorter side. */
export const KNOB = 0.3;
/** Room drawn around a piece's cell for its knobs (and its outline), as a share of the shorter side. */
export const KNOB_ROOM = 0.34;

/**
 * Knob directions for a rows × cols puzzle: `horizontal[r][c]` for the edge under row r (r < rows - 1), `vertical[r][c]`
 * for the edge right of column c (c < cols - 1). `random` gives 0..1 (seeded in tests, Math.random in the app).
 */
export function jigsawEdges(rows: number, cols: number, random: () => number): JigsawEdges {
  const pick = () => (random() < 0.5 ? -1 : 1);
  return {
    horizontal: Array.from({ length: Math.max(0, rows - 1) }, () => Array.from({ length: cols }, pick)),
    vertical: Array.from({ length: rows }, () => Array.from({ length: Math.max(0, cols - 1) }, pick)),
  };
}

/** Which way each edge of piece (r, c) bulges: +1 out, -1 in (a hole), 0 straight. */
export function pieceSides(edges: JigsawEdges, rows: number, cols: number, r: number, c: number) {
  return {
    top: r > 0 ? -edges.horizontal[r - 1]![c]! : 0,
    right: c < cols - 1 ? edges.vertical[r]![c]! : 0,
    bottom: r < rows - 1 ? edges.horizontal[r]![c]! : 0,
    left: c > 0 ? -edges.vertical[r]![c - 1]! : 0,
  };
}

/**
 * One edge's knob as (along, out) pairs: `along` 0..1 down the edge, `out` in knob units (1 = the full knob reach). The
 * neck pinches in before the round head, like a real jigsaw piece.
 */
const KNOB_CURVES: readonly (readonly [number, number])[][] = [
  [
    [0.4, 0],
    [0.42, 0.18],
    [0.38, 0.4],
  ],
  [
    [0.33, 0.72],
    [0.41, 1],
    [0.5, 1],
  ],
  [
    [0.59, 1],
    [0.67, 0.72],
    [0.62, 0.4],
  ],
  [
    [0.58, 0.18],
    [0.6, 0],
    [0.66, 0],
  ],
];

const n = (v: number) => String(Math.round(v * 100) / 100);

/**
 * The outline of piece (r, c), w × h, as SVG path data in the piece's own box: the cell starts at (`room`, `room`), so
 * knobs fit in a box (w + 2 room) × (h + 2 room) with room = KNOB_ROOM × min(w, h). Clockwise from the top left.
 */
export function piecePath(sides: ReturnType<typeof pieceSides>, w: number, h: number): string {
  const room = KNOB_ROOM * Math.min(w, h);
  const reach = KNOB * Math.min(w, h);
  const corners: [number, number][] = [
    [room, room],
    [room + w, room],
    [room + w, room + h],
    [room, room + h],
  ];
  const outs = [sides.top, sides.right, sides.bottom, sides.left];
  let d = `M${n(corners[0]![0])} ${n(corners[0]![1])}`;
  for (let e = 0; e < 4; e++) {
    const [ax, ay] = corners[e]!;
    const [bx, by] = corners[(e + 1) % 4]!;
    const len = Math.hypot(bx - ax, by - ay);
    const ux = (bx - ax) / len;
    const uy = (by - ay) / len;
    // Outward normal for a clockwise outline in screen coordinates (y down): the edge direction turned left.
    const nx = uy;
    const ny = -ux;
    const out = outs[e]!;
    const at = (t: number, o: number): string => `${n(ax + ux * t * len + nx * o * reach * out)} ${n(ay + uy * t * len + ny * o * reach * out)}`;
    if (out === 0) {
      d += `L${n(bx)} ${n(by)}`;
      continue;
    }
    d += `L${at(0.34, 0)}`;
    for (const [c1, c2, end] of KNOB_CURVES) d += `C${at(c1![0], c1![1])} ${at(c2![0], c2![1])} ${at(end![0], end![1])}`;
    d += `L${n(bx)} ${n(by)}`;
  }
  return `${d}Z`;
}
