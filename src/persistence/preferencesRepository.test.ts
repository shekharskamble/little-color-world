/** @jest-environment node */
import { openTestDatabase } from '../test-utils/nodeSqlite';
import { migrate } from './migrations';
import { getPreference, loadMusicOn, loadSoundsOn, saveMusicOn, saveSoundsOn } from './preferencesRepository';

async function freshDb() {
  const db = openTestDatabase();
  await migrate(db);
  return db;
}

describe('preferences', () => {
  it('has music on until it is turned off, and remembers the choice', async () => {
    const db = await freshDb();
    expect(await loadMusicOn(db)).toBe(true);
    await saveMusicOn(db, false);
    expect(await loadMusicOn(db)).toBe(false);
    await saveMusicOn(db, true);
    expect(await loadMusicOn(db)).toBe(true);
    expect(await getPreference(db, 'music')).toBe('on');
  });

  it('has button sounds on until turned off, kept apart from the music', async () => {
    const db = await freshDb();
    expect(await loadSoundsOn(db)).toBe(true);
    await saveSoundsOn(db, false);
    expect(await loadSoundsOn(db)).toBe(false);
    expect(await loadMusicOn(db)).toBe(true);
  });
});
