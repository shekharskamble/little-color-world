import { connectMove, isDotsDone } from '../engine/dots/dots';
import { listDotsItems } from './dots';
import { getNumberItem } from './numbers';
import { getPage } from './registry';
import { validateDotsItem } from './schema/validateDotsItem';

describe('Dot to Dot items', () => {
  it('has items', () => {
    expect(listDotsItems().length).toBeGreaterThan(0);
  });

  it.each(listDotsItems().map((i) => [i.id, i] as const))('%s is valid against its page and colours', (_, item) => {
    const page = getPage(item.pageId);
    expect(page).toBeDefined();
    expect(validateDotsItem(item, page ?? undefined).issues).toEqual([]);
    expect(getNumberItem(item.numberItemId)?.pageId).toBe(item.pageId);
  });

  it.each(listDotsItems().map((i) => [i.id, i] as const))('%s can be finished by dragging dot to dot', (_, item) => {
    const dots = item.dots.map(([x, y]) => ({ x, y }));
    let joined = 1;
    for (let i = 1; i < dots.length; i++) joined = connectMove(dots, joined, dots[i - 1]!, dots[i]!);
    expect(isDotsDone(dots, joined)).toBe(true);
  });

  it('has unique ids', () => {
    const ids = listDotsItems().map((i) => i.id);
    expect(new Set(ids).size).toBe(ids.length);
  });
});
