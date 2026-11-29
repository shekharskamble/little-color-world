/** @jest-environment node */
import { openTestDatabase } from '../test-utils/nodeSqlite';
import { loadAllDots, loadDots, loadPuzzles, loadReveal, loadReveals, saveDots, savePuzzleDone, saveReveal } from './activityRepository';
import { migrate } from './migrations';

async function freshDb() {
  const db = openTestDatabase();
  await migrate(db);
  return db;
}

describe('activity progress', () => {
  it('saves Magic Reveal rubs (rounded) and reads them back', async () => {
    const db = await freshDb();
    expect(await loadReveal(db, 'number-rocket', 1)).toBeNull();
    await saveReveal(db, 'number-rocket', 1, { rubs: [[10.4, 20.6, 30, 40]] }, false, 1000);
    await saveReveal(db, 'number-rocket', 1, { rubs: [[10, 21, 30, 40], [50, 60]] }, false, 2000);
    expect(await loadReveal(db, 'number-rocket', 1)).toEqual({ state: { rubs: [[10, 21, 30, 40], [50, 60]] }, completed: false });
  });

  it('keeps an item finished when it is played again', async () => {
    const db = await freshDb();
    await saveDots(db, 'dots-rocket', 2, { joined: 14 }, true);
    await saveDots(db, 'dots-rocket', 2, { joined: 3 }, false);
    expect(await loadDots(db, 'dots-rocket', 2)).toEqual({ state: { joined: 3 }, completed: true });
  });

  it('drops progress saved for another version of the item, but keeps the check', async () => {
    const db = await freshDb();
    await saveDots(db, 'dots-rocket', 1, { joined: 14 }, true);
    expect(await loadDots(db, 'dots-rocket', 2)).toEqual({ state: null, completed: true });
  });

  it('lists every item of one activity, kept apart from the other', async () => {
    const db = await freshDb();
    await saveDots(db, 'dots-earth', 1, { joined: 4 }, false);
    await saveDots(db, 'dots-rocket', 1, { joined: 14 }, true);
    await saveReveal(db, 'number-rocket', 1, { rubs: [] }, true);
    const dots = await loadAllDots(db, new Map([['dots-earth', 1], ['dots-rocket', 1]]));
    expect([...dots.keys()].sort()).toEqual(['dots-earth', 'dots-rocket']);
    expect(dots.get('dots-rocket')?.completed).toBe(true);
    expect(dots.get('dots-earth')?.state).toEqual({ joined: 4 });
    expect([...(await loadReveals(db, new Map([['number-rocket', 1]]))).keys()]).toEqual(['number-rocket']);
  });

  it('reads unreadable state as none', async () => {
    const db = await freshDb();
    await db.runAsync(
      `INSERT INTO activity_progress (activity, item_id, item_version, state_json, completed, updated_at) VALUES ('dots', 'dots-earth', 1, 'nope', 0, 1)`,
    );
    expect(await loadDots(db, 'dots-earth', 1)).toEqual({ state: null, completed: false });
  });

  it('saves a finished puzzle with its piece count', async () => {
    const db = await freshDb();
    await savePuzzleDone(db, 'number-rocket', 1, 6);
    await savePuzzleDone(db, 'number-rocket', 1, 9);
    const all = await loadPuzzles(db, new Map([['number-rocket', 1]]));
    expect(all.get('number-rocket')).toEqual({ state: { pieces: 9 }, completed: true });
  });
});
