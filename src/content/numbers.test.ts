import { listNumberItems } from './numbers';
import { getPage } from './registry';
import { validateNumberItem } from './schema/validateNumberItem';

describe('Color by Number items', () => {
  it('has at least one item', () => {
    expect(listNumberItems().length).toBeGreaterThan(0);
  });

  it.each(listNumberItems().map((i) => [i.id, i] as const))('%s is valid against its page', (_, item) => {
    const page = getPage(item.pageId);
    expect(page).toBeDefined();
    const result = validateNumberItem(item, page ?? undefined);
    expect(result.issues).toEqual([]);
    expect(result.ok).toBe(true);
  });

  it('has unique ids', () => {
    const ids = listNumberItems().map((i) => i.id);
    expect(new Set(ids).size).toBe(ids.length);
  });
});
