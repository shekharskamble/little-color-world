// The picture games (docs/UX.md "Shadow Match", "Memory Pairs", "Picture Puzzle"): dealing, matching and snapping.
// No scores, timers or failing: a wrong drop just slides back, a wrong pair just turns back over.

import type { Point } from '../geometry/path';

export type Rand = () => number;
export type Box = { x: number; y: number; width: number; height: number };

/** A shuffled copy (Fisher–Yates). */
export function shuffle<T>(items: readonly T[], rand: Rand = Math.random): T[] {
  const out = [...items];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [out[i], out[j]] = [out[j]!, out[i]!];
  }
  return out;
}

/** `n` different items picked at random (all of them if there are fewer). */
export function pick<T>(items: readonly T[], n: number, rand: Rand = Math.random): T[] {
  return shuffle(items, rand).slice(0, n);
}

/** The box whose area (grown by `pad` on every side) holds `p`, nearest centre first; -1 for none. */
export function dropTarget(boxes: readonly Box[], p: Point, pad = 0): number {
  let best = -1;
  let bestDist = Infinity;
  boxes.forEach((b, i) => {
    if (p.x < b.x - pad || p.x > b.x + b.width + pad || p.y < b.y - pad || p.y > b.y + b.height + pad) return;
    const d = Math.hypot(p.x - (b.x + b.width / 2), p.y - (b.y + b.height / 2));
    if (d < bestDist) [best, bestDist] = [i, d];
  });
  return best;
}

// Shadow Match ---------------------------------------------------------------------------------------------------

/**
 * A round: `count` pictures as shadows in a row (`shadows`), and the same pictures as cards in a different order
 * (`cards`), so no card starts under its own shadow when that can be avoided.
 */
export function shadowRound(pool: readonly string[], count: number, rand: Rand = Math.random): { shadows: string[]; cards: string[] } {
  const shadows = pick(pool, count, rand);
  let cards = shuffle(shadows, rand);
  for (let tries = 0; tries < 10 && shadows.length > 1 && cards.some((c, i) => c === shadows[i]); tries++) cards = shuffle(shadows, rand);
  return { shadows, cards };
}

// Memory Pairs ---------------------------------------------------------------------------------------------------

export type MemoryCard = { picture: string; matched: boolean };
export type MemoryState = { cards: readonly MemoryCard[]; open: readonly number[] };

/** `pairs` pictures, two cards each, shuffled, all face down. */
export function dealMemory(pool: readonly string[], pairs: number, rand: Rand = Math.random): MemoryState {
  const pictures = pick(pool, pairs, rand);
  return { cards: shuffle([...pictures, ...pictures], rand).map((picture) => ({ picture, matched: false })), open: [] };
}

/**
 * Turns card `i` face up. A third card can't be turned while two are open (they turn back first, `settleMemory`);
 * matched and already open cards ignore taps. Two open cards with the same picture become matched at once.
 */
export function flipMemory(state: MemoryState, i: number): MemoryState {
  const card = state.cards[i];
  if (!card || card.matched || state.open.includes(i) || state.open.length >= 2) return state;
  const open = [...state.open, i];
  if (open.length < 2) return { ...state, open };
  const [a, b] = open as [number, number];
  if (state.cards[a]!.picture !== state.cards[b]!.picture) return { ...state, open };
  return { cards: state.cards.map((c, k) => (k === a || k === b ? { ...c, matched: true } : c)), open: [] };
}

/** Turns an unmatched open pair back over (after the child has had a look). */
export function settleMemory(state: MemoryState): MemoryState {
  return state.open.length === 2 ? { ...state, open: [] } : state;
}

/**
 * The table layout that gives the biggest cards, in an area `w` x `h`: every column count that makes full rows is
 * tried. `gap` is around and between cards; `aspect` is a card's width / height.
 */
export function memoryGrid(count: number, w: number, h: number, gap: number, aspect: number): { cols: number; rows: number; cardW: number } {
  let best = { cols: count, rows: 1, cardW: 0 };
  for (let cols = 1; cols <= count; cols++) {
    if (count % cols !== 0) continue;
    const rows = count / cols;
    const cardW = Math.max(0, Math.min((w - gap * (cols + 1)) / cols, ((h - gap * (rows + 1)) / rows) * aspect));
    if (cardW > best.cardW) best = { cols, rows, cardW };
  }
  return best;
}

export function isMemoryDone(state: MemoryState): boolean {
  return state.cards.length > 0 && state.cards.every((c) => c.matched);
}

// Picture Puzzle -------------------------------------------------------------------------------------------------

/** Piece grids by size: 4, 6 and 9 pieces. */
export const PUZZLE_SIZES = { 4: { rows: 2, cols: 2 }, 6: { rows: 2, cols: 3 }, 9: { rows: 3, cols: 3 } } as const;
export type PuzzleSize = keyof typeof PUZZLE_SIZES;

/** The board cell of piece `i` (row-major), inside a board box. */
/**
 * The puzzle board's width in a w × h play area (the board left, the waiting pieces in a block to its right). Jigsaw
 * knobs reach past each piece (src/engine/games/jigsaw.ts), so the waiting pieces need room between them: the board
 * shrinks (to 60% at most) until every piece has its own spot, never overlapping another (owner 2026-12-24).
 */
export function puzzleBoardWidth(
  w: number,
  h: number,
  size: PuzzleSize,
  o: { pad: number; trayGap: number; share: number; aspect: number; knob: number },
): number {
  const { rows, cols } = PUZZLE_SIZES[size];
  const max = Math.max(0, Math.min(w * o.share - o.pad * 2, (w - o.pad * 3 - o.trayGap) / 2, (h - o.pad * 2) * o.aspect));
  for (let k = 1; k >= 0.6 - 1e-9; k -= 0.05) {
    const board = max * k;
    const pw = board / cols;
    const ph = board / o.aspect / rows;
    const knob = o.knob * Math.min(pw, ph);
    const gap = o.trayGap + knob;
    const trayW = w - (o.pad + board + o.pad + knob) - o.pad;
    const trayH = h - o.pad * 2;
    const across = Math.max(1, Math.min(size, Math.floor((trayW + gap) / (pw + gap))));
    const down = Math.ceil(size / across);
    if (down * ph + (down - 1) * gap <= trayH && across * pw + (across - 1) * gap <= trayW) return board;
  }
  return max * 0.6;
}

export function pieceCell(board: Box, size: PuzzleSize, i: number): Box {
  const { rows, cols } = PUZZLE_SIZES[size];
  const width = board.width / cols;
  const height = board.height / rows;
  return { x: board.x + (i % cols) * width, y: board.y + Math.floor(i / cols) * height, width, height };
}

/**
 * Whether a piece dropped with its centre at `p` belongs in its cell: within `share` of the cell's size from the
 * cell's centre (generous for small hands).
 */
export function snapsHome(cell: Box, p: Point, share = 0.45): boolean {
  return Math.abs(p.x - (cell.x + cell.width / 2)) <= cell.width * share && Math.abs(p.y - (cell.y + cell.height / 2)) <= cell.height * share;
}
