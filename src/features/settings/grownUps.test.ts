/** @jest-environment node */
import { migrate } from '@/persistence/migrations';
import { getPreference, setPreference } from '@/persistence/preferencesRepository';
import { openTestDatabase } from '@/test-utils/nodeSqlite';

import { grownUpsCardOpened, loadGrownUps, noteDay, noteFinished, takeRatingTurn } from './grownUps';

async function freshDb() {
  const db = openTestDatabase();
  await migrate(db);
  return db;
}
const saved = async (db: Awaited<ReturnType<typeof freshDb>>) => JSON.parse((await getPreference(db, 'grownUps')) ?? 'null');

describe('grown-ups card store', () => {
  it('saves what was finished and reads it back', async () => {
    const db = await freshDb();
    await loadGrownUps(db);
    noteFinished();
    noteFinished('color:dino');
    noteFinished('color:dino');
    await loadGrownUps(db);
    expect(await saved(db)).toMatchObject({ finished: 2, counted: ['color:dino'], opened: false });
  });

  it('starts again from an unreadable value', async () => {
    const db = await freshDb();
    await setPreference(db, 'grownUps', '{"finished":"lots"}');
    await loadGrownUps(db);
    expect(await saved(db)).toMatchObject({ finished: 0 });
  });

  it('gives one rating turn per version once settled in', async () => {
    const db = await freshDb();
    await loadGrownUps(db);
    expect(takeRatingTurn('1.2.0')).toBe(false);
    for (let i = 0; i < 5; i++) noteFinished();
    noteDay(new Date(2020, 0, 1));
    noteDay(new Date(2020, 0, 2));
    expect(takeRatingTurn('1.2.0')).toBe(true);
    expect(takeRatingTurn('1.2.0')).toBe(false);
    grownUpsCardOpened();
    expect(await saved(db)).toMatchObject({ opened: true, askedVersion: '1.2.0' });
  });
});
