import { cellsOf, isSafe, lettersOf, lineOfCells, makePuzzle, wordAt, type Puzzle } from './puzzle';

const FILLER = [...'ABCDEFGHIJKLMNOPRSTUVWY'];
const BLOCKED = ['BAD'];

function readCells(p: Puzzle, i: number): string {
  return cellsOf(p.placements[i]!).map((c) => p.grid[c.row]![c.col]).join('');
}

describe('makePuzzle', () => {
  it('hides every word across or down, in a full grid, the same way every time', () => {
    const words = ['DUCK', 'HEN', 'COW'];
    const p = makePuzzle(words, { size: 4, seed: 7, filler: FILLER, blocked: BLOCKED })!;
    expect(p.grid.flat()).toHaveLength(16);
    expect(p.grid.flat().every((l) => l.length === 1)).toBe(true);
    words.forEach((w, i) => expect(readCells(p, i)).toBe(w));
    expect(makePuzzle(words, { size: 4, seed: 7, filler: FILLER, blocked: BLOCKED })).toEqual(p);
  });

  it('never leaves a blocked word or a second copy of a hidden word anywhere, over many seeds', () => {
    const words = ['FISH', 'CRAB', 'BUG'];
    for (let seed = 1; seed <= 200; seed++) {
      const p = makePuzzle(words, { size: 4, seed, filler: FILLER, blocked: ['BAD', 'SUX'] });
      if (!p) continue;
      expect(isSafe(p.grid, words, ['BAD', 'SUX'], p.placements)).toBe(true);
    }
  });

  it('works with kana: one character per cell', () => {
    const p = makePuzzle(['ねこ', 'いぬ', 'ほし'], { size: 4, seed: 3, filler: [...'あいうえおかきくけこさしすせそ'], blocked: [] })!;
    expect(lettersOf('ねこ')).toEqual(['ね', 'こ']);
    expect(readCells(p, 0)).toBe('ねこ');
  });

  it('gives up cleanly when the words cannot fit', () => {
    expect(makePuzzle(['ELEPHANT'], { size: 4, seed: 1, filler: FILLER, blocked: [] })).toBeNull();
  });
});

describe('isSafe', () => {
  it('finds a blocked word read backwards or down', () => {
    const grid = [
      ['D', 'A', 'B', 'X'],
      ['X', 'X', 'X', 'X'],
      ['X', 'X', 'X', 'X'],
      ['X', 'X', 'X', 'X'],
    ];
    expect(isSafe(grid, [], ['BAD'])).toBe(false);
    expect(isSafe(grid, [], ['XXXXX'])).toBe(true);
  });

  it('allows a blocked word only when it lies wholly inside a hidden word', () => {
    // "DAB" across the top holds "BAD" backwards; as the hidden word itself it is fine, but not if it runs into filler.
    const grid = [
      ['D', 'A', 'B', 'X'],
      ['X', 'X', 'X', 'X'],
      ['X', 'X', 'X', 'X'],
      ['X', 'X', 'X', 'X'],
    ];
    const dab = { word: 'DAB', letters: ['D', 'A', 'B'], row: 0, col: 0, dir: 'across' as const };
    expect(isSafe(grid, ['DAB'], ['BAD'], [dab])).toBe(true);
    const shortWord = { word: 'DA', letters: ['D', 'A'], row: 0, col: 0, dir: 'across' as const };
    expect(isSafe(grid, ['DA'], ['BAD'], [shortWord])).toBe(false);
  });
});

describe('reading a drag', () => {
  it('turns a drag into a straight line along its main direction', () => {
    expect(lineOfCells({ row: 1, col: 0 }, { row: 2, col: 3 }, 4)).toEqual([
      { row: 1, col: 0 },
      { row: 1, col: 1 },
      { row: 1, col: 2 },
      { row: 1, col: 3 },
    ]);
    expect(lineOfCells({ row: 3, col: 2 }, { row: 0, col: 2 }, 4).map((c) => c.row)).toEqual([3, 2, 1, 0]);
    expect(lineOfCells({ row: 0, col: 0 }, { row: 9, col: 0 }, 4)).toHaveLength(4);
  });

  it('finds the word whichever way it is dragged, and nothing for a near miss', () => {
    const p = makePuzzle(['DUCK', 'HEN', 'COW'], { size: 4, seed: 11, filler: FILLER, blocked: [] })!;
    const cells = cellsOf(p.placements[1]!);
    expect(wordAt(p, cells)).toBe(1);
    expect(wordAt(p, [...cells].reverse())).toBe(1);
    expect(wordAt(p, cells.slice(0, -1))).toBe(-1);
  });
});
