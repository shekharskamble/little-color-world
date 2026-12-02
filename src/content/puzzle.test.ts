import { listNumberItems } from './numbers';
import { listPuzzleItems } from './puzzle';
import { getPage } from './registry';
import { listRevealItems } from './reveal';
import { validateRevealItem } from './schema/validateRevealItem';

describe('Picture Puzzle items', () => {
  it('has items', () => {
    expect(listPuzzleItems().length).toBeGreaterThan(0);
  });

  it.each(listPuzzleItems().map((i) => [i.id, i] as const))('%s colours every part of its page', (_, item) => {
    const page = getPage(item.pageId);
    expect(page).toBeDefined();
    expect(validateRevealItem(item, page ?? undefined).issues).toEqual([]);
  });

  it('uses its own pictures, none of Color by Number’s or Magic Reveal’s', () => {
    const elsewhere = new Set([...listNumberItems(), ...listRevealItems()].map((i) => i.pageId));
    expect(listPuzzleItems().filter((i) => elsewhere.has(i.pageId))).toEqual([]);
  });

  it('has unique ids and pages', () => {
    const items = listPuzzleItems();
    expect(new Set(items.map((i) => i.id)).size).toBe(items.length);
    expect(new Set(items.map((i) => i.pageId)).size).toBe(items.length);
  });
});
