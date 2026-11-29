import { listDotsItems } from '@/content/dots';
import { getNumberItem, listNumberItems } from '@/content/numbers';
import { getPuzzleItem, listPuzzleItems } from '@/content/puzzle';
import { getPage } from '@/content/registry';
import type { ColoringPage } from '@/content/schema/page';
import { referenceFills } from '@/engine/colorByNumber/colorByNumber';
import type { FillMap } from '@/engine/coloring/history';
import { revealFills } from '@/engine/reveal/reveal';

/**
 * A finished, coloured picture for the picture games: a Color by Number picture in its colours (Shadow Match, Memory
 * Pairs), or one of Picture Puzzle's own (owner 2026-11-29). Magic Reveal's pictures are left out so they stay a
 * surprise.
 */
export type ColouredPicture = {
  id: string;
  page: ColoringPage;
  /** Every part coloured, background included (a full picture: puzzle pieces, memory cards). */
  fills: FillMap;
  /** The same without the background (the picture alone on white: Shadow Match cards). */
  parts: FillMap;
};

const cache = new Map<string, ColouredPicture | null>();

export function colouredPicture(numberItemId: string): ColouredPicture | null {
  if (cache.has(numberItemId)) return cache.get(numberItemId)!;
  const item = getNumberItem(numberItemId);
  const page = item && getPage(item.pageId);
  let picture: ColouredPicture | null = null;
  if (item && page) {
    const fills = referenceFills(item);
    const { background: _, ...parts } = fills;
    picture = { id: item.id, page, fills, parts };
  }
  cache.set(numberItemId, picture);
  return picture;
}

/** Every coloured picture the games can use. */
export function picturePool(): string[] {
  return listNumberItems()
    .map((i) => i.id)
    .filter((id) => colouredPicture(id));
}

/**
 * Pictures whose outline reads clearly as a shadow: the Dot to Dot ones (chosen by eye for their silhouettes; no sea
 * or ground under them).
 */
export function shadowPool(): string[] {
  return [...new Set(listDotsItems().map((i) => i.numberItemId))].filter((id) => colouredPicture(id));
}

const puzzleCache = new Map<string, ColouredPicture | null>();

/** One of Picture Puzzle's own pictures, by puzzle item id. */
export function puzzlePicture(puzzleItemId: string): ColouredPicture | null {
  if (puzzleCache.has(puzzleItemId)) return puzzleCache.get(puzzleItemId)!;
  const item = getPuzzleItem(puzzleItemId);
  const page = item && getPage(item.pageId);
  let picture: ColouredPicture | null = null;
  if (item && page) {
    const fills = revealFills(item);
    const { background: _, ...parts } = fills;
    picture = { id: item.id, page, fills, parts };
  }
  puzzleCache.set(puzzleItemId, picture);
  return picture;
}

/** Picture Puzzle's pictures, by puzzle item id. */
export function puzzlePool(): string[] {
  return listPuzzleItems()
    .map((i) => i.id)
    .filter((id) => puzzlePicture(id));
}
