import { TINY_PREFIX } from '@/engine/coloring/smallHoles';
import { getNumberItem } from '@/content/numbers';
import { pictureColors } from '@/content/pictureColors';
import { getPage } from '@/content/registry';
import type { FillStyle } from '@/content/schema/fill';
import { referenceFills } from '@/engine/colorByNumber/colorByNumber';
import type { FillMap } from '@/engine/coloring/history';

/** Cheerful colours for a picture that has none of its own. */
const CHEERFUL = ['#FF8FB8', '#FFC93C', '#7FD48A', '#6FB7F5', '#B79BF0', '#FFAA5C', '#5FD3C4', '#F48FB1'];

/**
 * A picture in colour, the same every time: its hand-picked colours (content/colors.json), else its Color by Number
 * colours (the background left white), else each part a cheerful colour in turn. Used by Trace's finish and Word
 * Search's found pictures.
 */
export function pictureFills(pageId: string, numberItemId?: string): FillMap {
  const picked = pictureColors(pageId);
  if (picked) return picked;
  const number = numberItemId ? getNumberItem(numberItemId) : undefined;
  if (number) {
    const { background: _, ...parts } = referenceFills(number);
    return parts;
  }
  const page = getPage(pageId);
  if (!page) return {};
  const out: Record<string, FillStyle> = {};
  page.regions
    // Tiny parts (spaces between lines, opened for zoom) stay white, as they always were.
    .filter((r) => !r.locked && r.id !== 'background' && !r.id.startsWith(TINY_PREFIX))
    .forEach((r, i) => (out[r.id] = { type: 'solid', color: CHEERFUL[i % CHEERFUL.length]! }));
  return out;
}
