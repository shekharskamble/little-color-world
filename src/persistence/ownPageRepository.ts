import { ColoringPage } from '../content/schema/page';

import type { SqlDatabase } from './sql';

/**
 * My Pages: colouring pages made on this device from a photo of a drawing (docs/UX.md "My Pages"). Each is stored whole
 * as page JSON; the photo is not kept. Newest first.
 */
export async function listOwnPages(db: SqlDatabase): Promise<ColoringPage[]> {
  const rows = await db.getAllAsync<{ page_id: string; page_json: string }>(
    'SELECT page_id, page_json FROM own_page ORDER BY created_at DESC',
  );
  const pages: ColoringPage[] = [];
  for (const r of rows) {
    // A row that no longer parses (should never happen) is skipped rather than breaking the theme.
    try {
      const parsed = ColoringPage.safeParse(JSON.parse(r.page_json));
      if (parsed.success) pages.push(parsed.data);
      else console.warn(`Own page ${r.page_id} is invalid`, parsed.error.issues);
    } catch (e) {
      console.warn(`Own page ${r.page_id} could not be read`, e);
    }
  }
  return pages;
}

export async function saveOwnPage(db: SqlDatabase, page: ColoringPage, now = Date.now()): Promise<void> {
  await db.runAsync(
    'INSERT OR REPLACE INTO own_page (page_id, page_json, created_at) VALUES (?, ?, ?)',
    page.id,
    JSON.stringify(page),
    now,
  );
}

/** Deletes the page and the child's colouring of it. */
export async function deleteOwnPage(db: SqlDatabase, pageId: string): Promise<void> {
  await db.withTransactionAsync(async () => {
    await db.runAsync('DELETE FROM own_page WHERE page_id = ?', pageId);
    await db.runAsync('DELETE FROM artwork WHERE page_id = ?', pageId);
  });
}

/** Deletes every My Pages page and the child's colouring of them (Settings → Delete all My Pages). */
export async function deleteAllOwnPages(db: SqlDatabase): Promise<void> {
  await db.withTransactionAsync(async () => {
    await db.runAsync('DELETE FROM artwork WHERE page_id IN (SELECT page_id FROM own_page)');
    await db.runAsync('DELETE FROM own_page');
  });
}
