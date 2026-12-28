import { ColoringPage } from '../content/schema/page';
import type { Stroke } from '../engine/coloring/history';

import type { SqlDatabase } from './sql';

/**
 * Free Drawing (docs/UX.md "Free Drawing"): finished drawings, each kept as the page it became (so it can be coloured)
 * and the strokes it was drawn with (so a later version could reopen it for more drawing). Newest first.
 */
export async function listDrawings(db: SqlDatabase): Promise<ColoringPage[]> {
  const rows = await db.getAllAsync<{ page_id: string; page_json: string }>('SELECT page_id, page_json FROM drawing ORDER BY created_at DESC');
  const pages: ColoringPage[] = [];
  for (const r of rows) {
    // A row that no longer parses (should never happen) is skipped rather than breaking the screen.
    try {
      const parsed = ColoringPage.safeParse(JSON.parse(r.page_json));
      if (parsed.success) pages.push(parsed.data);
      else console.warn(`Drawing ${r.page_id} is invalid`, parsed.error.issues);
    } catch (e) {
      console.warn(`Drawing ${r.page_id} could not be read`, e);
    }
  }
  return pages;
}

export async function saveDrawing(db: SqlDatabase, page: ColoringPage, strokes: readonly Stroke[], now = Date.now()): Promise<void> {
  await db.runAsync(
    'INSERT OR REPLACE INTO drawing (page_id, page_json, strokes_json, created_at) VALUES (?, ?, ?, ?)',
    page.id,
    JSON.stringify(page),
    JSON.stringify(strokes),
    now,
  );
}

/** Forgets the drawing in progress (after it became a page, or on Start over), so the next one starts blank. */
export async function clearDraft(db: SqlDatabase, draftId: string): Promise<void> {
  await db.runAsync('DELETE FROM artwork WHERE page_id = ?', draftId);
}
