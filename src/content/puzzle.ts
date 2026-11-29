import puzzleJson from '../../content/puzzle.json';
import { RevealItem } from './schema/reveal';

/**
 * Picture Puzzle's own pictures (owner 2026-11-29: not Color by Number's), bundled from content/puzzle.json: a page
 * with a colour for every part, the same shape as a Magic Reveal item. Each is checked against its page in `npm test`
 * (puzzle.test.ts); here they get the schema check only, and an item that fails it is left out rather than crashing.
 */
export type PuzzleItem = RevealItem;

const ITEMS: readonly PuzzleItem[] = (puzzleJson as unknown[])
  .flatMap((raw) => {
    const parsed = RevealItem.safeParse(raw);
    if (!parsed.success) console.warn('Skipping invalid Picture Puzzle item', parsed.error.issues[0]);
    return parsed.success ? [parsed.data] : [];
  })
  .sort((a, b) => a.order - b.order);

export function listPuzzleItems(): readonly PuzzleItem[] {
  return ITEMS;
}

export function getPuzzleItem(id: string): PuzzleItem | undefined {
  return ITEMS.find((i) => i.id === id);
}
