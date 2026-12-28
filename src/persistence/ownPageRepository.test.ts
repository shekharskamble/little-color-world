/** @jest-environment node */
import type { ColoringPage } from '../content/schema/page';
import { openTestDatabase } from '../test-utils/nodeSqlite';
import { migrate } from './migrations';
import { deleteAllOwnPages, deleteOwnPage, listOwnPages, saveOwnPage } from './ownPageRepository';
import { loadMyPagesOn, saveMyPagesOn } from './preferencesRepository';

async function freshDb() {
  const db = openTestDatabase();
  await migrate(db);
  return db;
}

function page(id: string): ColoringPage {
  return {
    schemaVersion: 1,
    id,
    version: 1,
    themeId: 'my-pages',
    title: 'My drawing',
    ageBand: 'all',
    viewBox: [0, 0, 1024, 768],
    background: '#FFFFFF',
    outlineColor: '#1E1B2E',
    regions: [
      { id: 'part-1', d: 'M100 100 L400 100 L400 400 Z', fillRule: 'evenodd', locked: false },
      { id: 'artwork', d: 'M90 90 L410 90 L410 410 Z', fillRule: 'evenodd', locked: true, defaultFill: { type: 'solid', color: '#1E1B2E' } },
    ],
    outline: [],
  };
}

describe('ownPageRepository', () => {
  it('keeps pages newest first, whole', async () => {
    const db = await freshDb();
    await saveOwnPage(db, page('my-a'), 1000);
    await saveOwnPage(db, page('my-b'), 2000);
    const pages = await listOwnPages(db);
    expect(pages.map((p) => p.id)).toEqual(['my-b', 'my-a']);
    expect(pages[0]).toEqual(page('my-b'));
  });

  it('deletes a page together with the colouring of it', async () => {
    const db = await freshDb();
    await saveOwnPage(db, page('my-a'), 1000);
    await db.runAsync(
      `INSERT INTO artwork (id, kind, page_id, page_version, state_json, status, created_at, updated_at)
       VALUES ('w1', 'coloring', 'my-a', 1, '{}', 'in_progress', 1, 1), ('w2', 'coloring', 'animal-01', 1, '{}', 'in_progress', 1, 1)`,
    );
    await deleteOwnPage(db, 'my-a');
    expect(await listOwnPages(db)).toEqual([]);
    const left = await db.getAllAsync<{ id: string }>('SELECT id FROM artwork');
    expect(left.map((r) => r.id)).toEqual(['w2']);
  });

  it('skips a stored page that no longer parses', async () => {
    const db = await freshDb();
    await db.runAsync("INSERT INTO own_page (page_id, page_json, created_at) VALUES ('bad', '{\"id\":1}', 1)");
    await saveOwnPage(db, page('my-a'), 2);
    const warn = jest.spyOn(console, 'warn').mockImplementation(() => {});
    expect((await listOwnPages(db)).map((p) => p.id)).toEqual(['my-a']);
    warn.mockRestore();
  });

  it('deletes every page and only their colouring', async () => {
    const db = await freshDb();
    await saveOwnPage(db, page('my-a'), 1);
    await saveOwnPage(db, page('my-b'), 2);
    await db.runAsync(
      `INSERT INTO artwork (id, kind, page_id, page_version, state_json, status, created_at, updated_at)
       VALUES ('w1', 'coloring', 'my-a', 1, '{}', 'in_progress', 1, 1), ('w2', 'coloring', 'animal-01', 1, '{}', 'in_progress', 1, 1)`,
    );
    await deleteAllOwnPages(db);
    expect(await listOwnPages(db)).toEqual([]);
    expect((await db.getAllAsync<{ id: string }>('SELECT id FROM artwork')).map((r) => r.id)).toEqual(['w2']);
  });

  it('keeps My Pages off until a grown-up turns it on', async () => {
    const db = await freshDb();
    expect(await loadMyPagesOn(db)).toBe(false);
    await saveMyPagesOn(db, true);
    expect(await loadMyPagesOn(db)).toBe(true);
    await saveMyPagesOn(db, false);
    expect(await loadMyPagesOn(db)).toBe(false);
  });
});
