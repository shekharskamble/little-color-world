import { setOwnPages, setOwnPagesEnabled } from '@/content/registry';
import type { ColoringPage } from '@/content/schema/page';
import { deleteAllOwnPages, deleteOwnPage, listOwnPages, saveOwnPage } from '@/persistence/ownPageRepository';
import { loadMyPagesOn, saveMyPagesOn } from '@/persistence/preferencesRepository';
import type { SqlDatabase } from '@/persistence/sql';

/** My Pages from the database into the registry: at launch, and after every change. Off unless a grown-up turned it on. */
export async function loadOwnPages(db: SqlDatabase): Promise<void> {
  setOwnPagesEnabled(await loadMyPagesOn(db));
  setOwnPages(await listOwnPages(db));
}

/** Settings: turns My Pages on or off. Turning it off hides the theme but keeps the pages. */
export async function setMyPagesOn(db: SqlDatabase, on: boolean): Promise<void> {
  setOwnPagesEnabled(on);
  await saveMyPagesOn(db, on);
}

/** Settings: deletes every My Pages page and its colouring. */
export async function removeAllOwnPages(db: SqlDatabase): Promise<void> {
  await deleteAllOwnPages(db);
  await loadOwnPages(db);
}

export async function addOwnPage(db: SqlDatabase, page: ColoringPage): Promise<void> {
  await saveOwnPage(db, page);
  await loadOwnPages(db);
}

export async function removeOwnPage(db: SqlDatabase, pageId: string): Promise<void> {
  await deleteOwnPage(db, pageId);
  await loadOwnPages(db);
}

/** A new, unique page id ("my-" + time in base 36). */
export function newOwnPageId(now = Date.now()): string {
  return `my-${now.toString(36)}`;
}
