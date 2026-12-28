import { setDrawings } from '@/content/registry';
import type { Stroke } from '@/engine/coloring/history';
import { DRAFT_ID, drawingToPage } from '@/engine/drawing/drawingPage';
import { clearDraft, listDrawings, saveDrawing } from '@/persistence/drawingRepository';
import type { SqlDatabase } from '@/persistence/sql';

/** Finished drawings from the database into the registry: at launch, and after each new one. */
export async function loadDrawings(db: SqlDatabase): Promise<void> {
  setDrawings(await listDrawings(db));
}

/** A new, unique drawing page id ("drawing-" + time in base 36). */
export function newDrawingId(now = Date.now()): string {
  return `drawing-${now.toString(36)}`;
}

/**
 * The tick: turns the strokes into a page, keeps it, forgets the draft, and returns the page's id to colour. Takes about
 * a second on the device, so the screen shows "Getting your picture ready…" first.
 */
export async function finishDrawing(db: SqlDatabase, strokes: readonly Stroke[]): Promise<string> {
  const id = newDrawingId();
  const { page, stats } = drawingToPage(strokes, id);
  if (__DEV__) console.log(`Drawing: ${stats.regions} parts in ${stats.ms} ms`, JSON.stringify(stats.timings));
  await saveDrawing(db, page, strokes);
  await clearDraft(db, DRAFT_ID);
  await loadDrawings(db);
  return id;
}
