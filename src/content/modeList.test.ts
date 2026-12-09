import dotsJson from '../../content/dots.json';
import numbersJson from '../../content/numbers.json';
import puzzleJson from '../../content/puzzle.json';
import remoteJson from '../../content/remote.json';
import revealJson from '../../content/reveal.json';
import traceJson from '../../content/trace.json';
import { checkModes } from '../features/content-updates/modes';
import { getDotsItem, listDotsItems } from './dots';
import { getNumberItem, listNumberItems } from './numbers';
import { listPuzzleItems } from './puzzle';
import { existingContent, getPage, isBundledItem, setInstalledPacks } from './registry';
import { listRevealItems } from './reveal';
import type { NumberItem } from './schema/number';
import { PackModes } from './schema/pack';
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

describe('download-only activity entries (content/remote.json "items")', () => {
  // Left out of the bundled lists, so the per-activity tests do not see them: check them here exactly as the app does
  // before installing a pack.
  const remote = remoteJson.items;
  const files: Record<string, { id: string }[]> = { numbers: numbersJson, dots: dotsJson, reveal: revealJson, puzzle: puzzleJson, trace: traceJson };

  it('each one exists and passes its activity check against its page', () => {
    const modes = PackModes.parse(
      Object.fromEntries(Object.entries(files).map(([m, items]) => [m, items.filter((i) => remote.includes(`${m}:${i.id}`))])),
    );
    expect(Object.values(modes).reduce((n, list) => n + list.length, 0)).toBe(remote.length);
    const none = { numbers: new Set<string>(), dots: new Set<string>(), reveal: new Set<string>(), puzzle: new Set<string>(), trace: new Set<string>() };
    expect(() =>
      checkModes(modes, { page: (id) => getPage(id), taken: none, numberItemExists: (id) => getNumberItem(id) !== undefined }),
    ).not.toThrow();
  });
});
