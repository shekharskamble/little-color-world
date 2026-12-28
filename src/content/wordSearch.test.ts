import { getPage } from './registry';
import { getNumberItem } from './numbers';
import { GRID_SIZES, randomRound, wordItems, wordLang, wordSearchRules, type WordLang } from './wordSearch';
import { cellsOf, isSafe, lettersOf } from '../engine/wordSearch/puzzle';

const LANGS: WordLang[] = ['en', 'es', 'de', 'fr', 'pt-BR', 'ja'];

describe('Word Search content', () => {
  it('has no Word Search in Korean or Chinese, and British English uses the English words', () => {
    expect(wordLang('ko')).toBeNull();
    expect(wordLang('zh-Hant')).toBeNull();
    expect(wordLang('en-GB')).toBe('en');
  });

  it.each(LANGS)('%s: a big pool, every word with its picture, at most 6 letters', (lang) => {
    const items = wordItems(lang);
    expect(items.length).toBeGreaterThanOrEqual(60);
    for (const i of items) {
      expect(getPage(i.page)).not.toBeNull();
      if (i.colors) expect(getNumberItem(i.colors)?.pageId).toBe(i.page);
      expect(lettersOf(i.word).length).toBeLessThanOrEqual(6);
    }
  });

  it.each(LANGS)('%s: endless rounds at every size are safe, fit, and never repeat a picture or clash', (lang) => {
    for (const size of GRID_SIZES) {
      for (let seed = 1; seed <= 25; seed++) {
        const r = randomRound(lang, size, seed);
        expect(r).not.toBeNull();
        const words = r!.items.map((i) => i.word);
        expect(words).toHaveLength(size === 6 ? 4 : 3);
        expect(new Set(r!.items.map((i) => i.page)).size).toBe(words.length);
        for (const a of words) for (const b of words) if (a !== b) expect(a.includes(b)).toBe(false);
        expect(r!.puzzle.size).toBe(size);
        expect(isSafe(r!.puzzle.grid, words, wordSearchRules.BLOCKED[lang], r!.puzzle.placements)).toBe(true);
        r!.puzzle.placements.forEach((pl, i) => {
          expect(cellsOf(pl).map((c) => r!.puzzle.grid[c.row]![c.col]).join('')).toBe(lettersOf(words[i]!).join(''));
        });
      }
    }
  });

  it('gives different rounds for different seeds, and the same round for the same seed', () => {
    const a = randomRound('en', 4, 1)!;
    expect(randomRound('en', 4, 1)).toEqual(a);
    const words = new Set(Array.from({ length: 10 }, (_, i) => randomRound('en', 4, i + 1)!.items.map((x) => x.word).join()));
    expect(words.size).toBeGreaterThan(7);
  });

  it('keeps the words that still fit when the grid size changes, adding or swapping only what it must', () => {
    const small = randomRound('en', 4, 3)!;
    const bigger = randomRound('en', 5, 99, small.items)!;
    expect(bigger.items.map((i) => i.word)).toEqual(small.items.map((i) => i.word));
    const biggest = randomRound('en', 6, 7, small.items)!;
    expect(biggest.items.slice(0, 3).map((i) => i.word)).toEqual(small.items.map((i) => i.word));
    expect(biggest.items).toHaveLength(4);
    const long = randomRound('en', 6, 11)!;
    const back = randomRound('en', 4, 12, long.items)!;
    const fitting = long.items.filter((i) => i.word.length <= 4).map((i) => i.word).slice(0, 3);
    expect(back.items.slice(0, fitting.length).map((i) => i.word)).toEqual(fitting);
    expect(back.items.every((i) => i.word.length <= 4)).toBe(true);
  });

  it('keeps filler letters free of the accents and rare letters that only words use', () => {
    expect(wordSearchRules.FILLER.en).not.toContain('Q');
    expect(wordSearchRules.FILLER.es).not.toContain('Ñ');
  });
});
