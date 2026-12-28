import { getNumberItem } from '@/content/numbers';
import { getPage } from '@/content/registry';
import type { FillStyle } from '@/content/schema/fill';
import type { WordItem } from '@/content/wordSearch';
import { referenceFills } from '@/engine/colorByNumber/colorByNumber';
import type { FillMap } from '@/engine/coloring/history';
import { random } from '@/engine/wordSearch/puzzle';

/**
 * Word Search's paints (owner 2026-12-28: no palette, ready-made paints; solid colours only, patterns looked off): each
 * found word gets the next one, in an order shuffled per round. Soft pastels (owner 2026-12-28: tone the colours down), so
 * the dark letters read clearly on them.
 */
const PAINTS: readonly FillStyle[] = ['#FFB8D6', '#A9DDF5', '#FFE29A', '#A9E3B8', '#D6C8F7', '#FFCBA0', '#A6E6DD', '#F9C3D9'].map(
  (color) => ({ type: 'solid', color }),
);

/** The paints for a round's words, in a shuffled order (the same for the same seed). */
export function roundPaints(seed: number, count: number): FillStyle[] {
  const rand = random(seed ^ 0x5eed);
  const order = [...PAINTS];
  for (let i = order.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [order[i], order[j]] = [order[j]!, order[i]!];
  }
  return Array.from({ length: count }, (_, i) => order[i % order.length]!);
}

/** Cheerful colours for a found picture that has none of its own. */
const CHEERFUL = ['#FF8FB8', '#FFC93C', '#7FD48A', '#6FB7F5', '#B79BF0', '#FFAA5C', '#5FD3C4', '#F48FB1'];

/**
 * A found picture's colours: a Color by Number picture's own (the background left white), otherwise each part a
 * cheerful colour in turn, the same every time.
 */
export function foundFills(item: WordItem): FillMap {
  const number = item.colors ? getNumberItem(item.colors) : undefined;
  if (number) {
    const { background: _, ...parts } = referenceFills(number);
    return parts;
  }
  const page = getPage(item.page);
  if (!page) return {};
  const out: Record<string, FillStyle> = {};
  page.regions
    .filter((r) => !r.locked && r.id !== 'background')
    .forEach((r, i) => (out[r.id] = { type: 'solid', color: CHEERFUL[i % CHEERFUL.length]! }));
  return out;
}
