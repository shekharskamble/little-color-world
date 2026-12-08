import { getDotsItem, listDotsItems } from './dots';
import { getNumberItem, listNumberItems } from './numbers';
import { listPuzzleItems } from './puzzle';
import { existingContent, isBundledItem, setInstalledPacks } from './registry';
import { listRevealItems } from './reveal';
import type { NumberItem } from './schema/number';
import { listTraces } from './traces';

const bundledNumber = listNumberItems()[0]!;
const downloaded: NumberItem = { ...bundledNumber, id: 'number-downloaded', order: -1 };

afterEach(() => setInstalledPacks([]));

describe('activity lists with downloaded packs', () => {
  it('adds downloaded entries to the bundled ones, in order, and drops them with their pack', () => {
    const before = listNumberItems();
    expect(listNumberItems()).toBe(before); // the same array until content changes
    setInstalledPacks([{ id: 'p', version: 1, pages: [], modes: { numbers: [downloaded], dots: [], reveal: [], puzzle: [], trace: [] } }]);
    expect(listNumberItems()).toHaveLength(before.length + 1);
    expect(listNumberItems()[0]?.id).toBe('number-downloaded');
    expect(getNumberItem('number-downloaded')).toBe(downloaded);
    expect(existingContent().items.numbers.has('number-downloaded')).toBe(true);
    setInstalledPacks([]);
    expect(getNumberItem('number-downloaded')).toBeUndefined();
  });

  it('counts every bundled entry as taken, so a pack cannot reuse its id', () => {
    const taken = existingContent().items;
    expect(taken.numbers.size).toBe(listNumberItems().length);
    expect(taken.dots.size).toBe(listDotsItems().length);
    expect(taken.reveal.size).toBe(listRevealItems().length);
    expect(taken.puzzle.size).toBe(listPuzzleItems().length);
    expect(taken.trace.has(listTraces('pictures')[0]!.id)).toBe(true);
    expect(getDotsItem(listDotsItems()[0]!.id)).toBeDefined();
  });

  it('leaves entries for pages the app does not bundle out of the bundled lists', () => {
    expect(isBundledItem('numbers', bundledNumber.id, bundledNumber.pageId)).toBe(true);
    expect(isBundledItem('numbers', 'x', 'a-page-only-on-the-cdn')).toBe(false);
  });
});
