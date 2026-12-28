import type { FillStyle } from '@/content/schema/fill';
import type { WordItem } from '@/content/wordSearch';
import type { FillMap } from '@/engine/coloring/history';
import { random } from '@/engine/wordSearch/puzzle';
import { pictureFills } from '@/features/coloring/pictureFills';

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

/** A found picture's colours (src/features/coloring/pictureFills.ts). */
export function foundFills(item: WordItem): FillMap {
  return pictureFills(item.page, item.colors);
}
