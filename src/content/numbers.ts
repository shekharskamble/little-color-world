import numbersJson from '../../content/numbers.json';
import { modeList } from './modeList';
import { isBundledItem } from './registry';
import { NumberItem } from './schema/number';

/**
 * Color by Number items, bundled from content/numbers.json (written by `npm run lcw -- number add`). Each is checked
 * against its coloring page in `npm test` (numbers.test.ts); here they get the schema check only, and an item that
 * fails it is left out rather than crashing the app.
 */
const BUNDLED: readonly NumberItem[] = (numbersJson as unknown[])
  .flatMap((raw) => {
    const parsed = NumberItem.safeParse(raw);
    if (!parsed.success) console.warn('Skipping invalid Color by Number item', parsed.error.issues[0]);
    return parsed.success ? [parsed.data] : [];
  })
  .filter((i) => isBundledItem('numbers', i.id, i.pageId))
  .sort((a, b) => a.order - b.order);

const ITEMS = modeList('numbers', BUNDLED);

/** Bundled and downloaded, by order. */
export function listNumberItems(): readonly NumberItem[] {
  return ITEMS();
}

export function getNumberItem(id: string): NumberItem | undefined {
  return ITEMS().find((i) => i.id === id);
}
