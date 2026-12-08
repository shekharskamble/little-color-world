import revealJson from '../../content/reveal.json';
import { modeList } from './modeList';
import { isBundledItem } from './registry';
import { RevealItem } from './schema/reveal';

/**
 * Magic Reveal items, bundled from content/reveal.json. Each is checked against its coloring page in `npm test`
 * (reveal.test.ts); here they get the schema check only, and an item that fails it is left out rather than crashing.
 */
const BUNDLED: readonly RevealItem[] = (revealJson as unknown[])
  .flatMap((raw) => {
    const parsed = RevealItem.safeParse(raw);
    if (!parsed.success) console.warn('Skipping invalid Magic Reveal item', parsed.error.issues[0]);
    return parsed.success ? [parsed.data] : [];
  })
  .filter((i) => isBundledItem('reveal', i.id, i.pageId))
  .sort((a, b) => a.order - b.order);

const ITEMS = modeList('reveal', BUNDLED);

/** Bundled and downloaded, by order. */
export function listRevealItems(): readonly RevealItem[] {
  return ITEMS();
}

export function getRevealItem(id: string): RevealItem | undefined {
  return ITEMS().find((i) => i.id === id);
}
