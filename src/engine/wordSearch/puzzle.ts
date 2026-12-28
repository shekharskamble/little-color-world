// Word Search (docs/ROADMAP.md D16, docs/UX.md "Word Search"): a small letter grid with three picture words hidden
// across or down. Pure TS: making a puzzle, checking it is safe, and reading a drag as a line of letters.

export type Direction = 'across' | 'down';
export type Cell = { row: number; col: number };
/** One hidden word: its letters (one grid cell each; a kana counts as one) and where it starts. */
export type Placement = { word: string; letters: string[]; row: number; col: number; dir: Direction };
export type Puzzle = { size: number; grid: string[][]; placements: Placement[] };

export type PuzzleOptions = {
  /** Grid width and height. */
  size: number;
  /** Same seed, same puzzle: a round always looks the same. */
  seed: number;
  /** Letters used to fill the empty cells. */
  filler: readonly string[];
  /** Words that must never show up by accident, read across, down, or backwards (letters as in `filler`). */
  blocked: readonly string[];
  /** How many layouts to try before giving up. */
  attempts?: number;
};

/** Splits a word into grid letters: one cell per character (so a kana is one cell), upper case for alphabets. */
export function lettersOf(word: string): string[] {
  return Array.from(word.normalize('NFC').toLocaleUpperCase());
}

/** A small, fast, seedable random number generator (mulberry32). */
export function random(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** A stable number from a string (FNV-1a), for seeding a round from its id. */
export function seedOf(text: string): number {
  let h = 0x811c9dc5;
  for (const ch of text) {
    h ^= ch.codePointAt(0)!;
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h;
}

/** The cells a placement covers, first letter first. */
export function cellsOf(p: Pick<Placement, 'letters' | 'row' | 'col' | 'dir'>): Cell[] {
  return p.letters.map((_, i) => (p.dir === 'across' ? { row: p.row, col: p.col + i } : { row: p.row + i, col: p.col }));
}

type Line = { letters: string[]; cells: Cell[] };

/** Every line a child could read in the grid: each row and column, forwards and backwards, with each letter's cell. */
function lines(grid: string[][]): Line[] {
  const size = grid.length;
  const out: Line[] = [];
  for (let i = 0; i < size; i++) {
    const row: Cell[] = Array.from({ length: size }, (_, c) => ({ row: i, col: c }));
    const col: Cell[] = Array.from({ length: size }, (_, r) => ({ row: r, col: i }));
    for (const cells of [row, col, [...row].reverse(), [...col].reverse()]) out.push({ letters: cells.map((c) => grid[c.row]![c.col]!), cells });
  }
  return out;
}

/** Where `target` starts in `line`, every time. */
function occurrences(line: Line, target: readonly string[]): number[] {
  const at: number[] = [];
  for (let i = 0; i + target.length <= line.letters.length; i++) if (target.every((t, k) => line.letters[i + k] === t)) at.push(i);
  return at;
}

/**
 * Whether the grid is safe for a child: no blocked word anywhere, across, down or backwards, unless it sits wholly inside
 * one of the hidden words (かばん, "bag", holds ばか backwards: that is just the word), and each hidden word reads in
 * exactly one place, so there is only one to find.
 */
export function isSafe(grid: string[][], words: readonly string[], blocked: readonly string[], placements: readonly Placement[] = []): boolean {
  const all = lines(grid);
  const inWord = placements.map((p) => new Set(cellsOf(p).map((c) => `${c.row},${c.col}`)));
  for (const bad of blocked) {
    const b = lettersOf(bad);
    for (const line of all) {
      for (const start of occurrences(line, b)) {
        const cells = line.cells.slice(start, start + b.length).map((c) => `${c.row},${c.col}`);
        if (!inWord.some((set) => cells.every((k) => set.has(k)))) return false;
      }
    }
  }
  for (const w of words) {
    const target = lettersOf(w);
    const count = all.reduce((n, line) => n + occurrences(line, target).length, 0);
    // A palindrome (like "ANNA") reads the same both ways, so it is counted twice in one place.
    const palindrome = target.join('') === [...target].reverse().join('');
    if (count !== (palindrome ? 2 : 1)) return false;
  }
  return true;
}

/**
 * Hides the words (longest first, across or down, sharing a letter only where it matches), fills the rest from
 * `filler`, and keeps the first layout that is safe. Null if the words cannot fit.
 */
export function makePuzzle(words: readonly string[], o: PuzzleOptions): Puzzle | null {
  const rand = random(o.seed);
  const order = [...words].sort((a, b) => lettersOf(b).length - lettersOf(a).length);
  for (let attempt = 0; attempt < (o.attempts ?? 300); attempt++) {
    const grid: string[][] = Array.from({ length: o.size }, () => Array.from({ length: o.size }, () => ''));
    const placements: Placement[] = [];
    let ok = true;
    for (const word of order) {
      const letters = lettersOf(word);
      const options: Placement[] = [];
      for (const dir of ['across', 'down'] as const) {
        for (let row = 0; row < o.size; row++) {
          for (let col = 0; col < o.size; col++) {
            const p = { word, letters, row, col, dir };
            const cells = cellsOf(p);
            if (cells.some((c) => c.row >= o.size || c.col >= o.size)) continue;
            if (cells.every((c, i) => grid[c.row]![c.col] === '' || grid[c.row]![c.col] === letters[i])) options.push(p);
          }
        }
      }
      if (options.length === 0) {
        ok = false;
        break;
      }
      const pick = options[Math.floor(rand() * options.length)]!;
      cellsOf(pick).forEach((c, i) => (grid[c.row]![c.col] = letters[i]!));
      placements.push(pick);
    }
    if (!ok) continue;
    for (const row of grid) for (let c = 0; c < row.length; c++) if (row[c] === '') row[c] = o.filler[Math.floor(rand() * o.filler.length)]!;
    if (!isSafe(grid, words, o.blocked, placements)) continue;
    // Back in the order the words were given, so placement i is word i.
    placements.sort((a, b) => words.indexOf(a.word) - words.indexOf(b.word));
    return { size: o.size, grid, placements };
  }
  return null;
}

/**
 * The straight line of cells a drag covers, from where it started towards where the finger is: along the row if it
 * moved more sideways, down the column if it moved more up or down. Cells are inside the grid.
 */
export function lineOfCells(start: Cell, end: Cell, size: number): Cell[] {
  const clamp = (v: number) => Math.max(0, Math.min(size - 1, v));
  const s = { row: clamp(start.row), col: clamp(start.col) };
  const e = { row: clamp(end.row), col: clamp(end.col) };
  const across = Math.abs(e.col - s.col) >= Math.abs(e.row - s.row);
  const n = across ? Math.abs(e.col - s.col) : Math.abs(e.row - s.row);
  const step = across ? Math.sign(e.col - s.col) : Math.sign(e.row - s.row);
  return Array.from({ length: n + 1 }, (_, i) => (across ? { row: s.row, col: s.col + i * step } : { row: s.row + i * step, col: s.col }));
}

/** Which hidden word (its index) these cells are, read either way; -1 if none. */
export function wordAt(puzzle: Puzzle, cells: readonly Cell[]): number {
  const key = (cs: readonly Cell[]) => cs.map((c) => `${c.row},${c.col}`).join(' ');
  const drag = key(cells);
  const back = key([...cells].reverse());
  return puzzle.placements.findIndex((p) => {
    const k = key(cellsOf(p));
    return k === drag || k === back;
  });
}
