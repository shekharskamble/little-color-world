import { listNumberItems } from './numbers';
import { getPage } from './registry';
import { listRevealItems } from './reveal';
import { validateRevealItem } from './schema/validateRevealItem';

describe('Magic Reveal items', () => {
  it('has items', () => {
    expect(listRevealItems().length).toBeGreaterThan(0);
  });

  it.each(listRevealItems().map((i) => [i.id, i] as const))('%s colours every part of its page', (_, item) => {
    const page = getPage(item.pageId);
    expect(page).toBeDefined();
    expect(validateRevealItem(item, page ?? undefined).issues).toEqual([]);
  });

  it('uses its own pictures, none of Color by Number’s (they would not be a surprise)', () => {
    const numbered = new Set(listNumberItems().map((i) => i.pageId));
    expect(listRevealItems().filter((i) => numbered.has(i.pageId))).toEqual([]);
  });

  it('has unique ids and pages', () => {
    const items = listRevealItems();
    expect(new Set(items.map((i) => i.id)).size).toBe(items.length);
    expect(new Set(items.map((i) => i.pageId)).size).toBe(items.length);
  });
});
