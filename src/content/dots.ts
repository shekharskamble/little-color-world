import dotsJson from '../../content/dots.json';
import { modeList } from './modeList';
import { isBundledItem } from './registry';
import { DotsItem } from './schema/dots';

/**
 * Dot to Dot items, bundled from content/dots.json (written by `npm run lcw -- dots add`). Each is checked against its
 * page and Color by Number item in `npm test` (dots.test.ts); here they get the schema check only, and an item that
 * fails it is left out rather than crashing the app.
 */
const BUNDLED: readonly DotsItem[] = (dotsJson as unknown[])
  .flatMap((raw) => {
    const parsed = DotsItem.safeParse(raw);
    if (!parsed.success) console.warn('Skipping invalid Dot to Dot item', parsed.error.issues[0]);
    return parsed.success ? [parsed.data] : [];
  })
  .filter((i) => isBundledItem('dots', i.id, i.pageId))
  .sort((a, b) => a.order - b.order);

const ITEMS = modeList('dots', BUNDLED);

/** Bundled and downloaded, by order. */
export function listDotsItems(): readonly DotsItem[] {
  return ITEMS();
}

export function getDotsItem(id: string): DotsItem | undefined {
  return ITEMS().find((i) => i.id === id);
}
