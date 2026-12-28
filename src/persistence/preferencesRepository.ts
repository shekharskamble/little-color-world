import type { SqlDatabase } from './sql';

/** Small settings kept on the device, in the `preferences` table (key → text). */
export type PreferenceKey = 'music' | 'sounds' | 'myPages';

export async function getPreference(db: SqlDatabase, key: PreferenceKey): Promise<string | null> {
  const row = await db.getFirstAsync<{ value: string }>('SELECT value FROM preferences WHERE key = ?', key);
  return row?.value ?? null;
}

export async function setPreference(db: SqlDatabase, key: PreferenceKey, value: string): Promise<void> {
  await db.runAsync('INSERT INTO preferences (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value', key, value);
}

/** Menu music is on unless it was turned off (owner 2026-12-05). */
export async function loadMusicOn(db: SqlDatabase): Promise<boolean> {
  return (await getPreference(db, 'music')) !== 'off';
}

export function saveMusicOn(db: SqlDatabase, on: boolean): Promise<void> {
  return setPreference(db, 'music', on ? 'on' : 'off');
}

/** Button taps and the ta-da are on unless a grown-up turned them off in Settings (owner 2026-12-05). */
export async function loadSoundsOn(db: SqlDatabase): Promise<boolean> {
  return (await getPreference(db, 'sounds')) !== 'off';
}

export function saveSoundsOn(db: SqlDatabase, on: boolean): Promise<void> {
  return setPreference(db, 'sounds', on ? 'on' : 'off');
}

/**
 * My Pages (docs/UX.md "My Pages") is off until a grown-up turns it on in Settings (owner 2026-12-28): a family that does
 * not want photos turned into pages never sees the theme or a camera prompt.
 */
export async function loadMyPagesOn(db: SqlDatabase): Promise<boolean> {
  return (await getPreference(db, 'myPages')) === 'on';
}

export function saveMyPagesOn(db: SqlDatabase, on: boolean): Promise<void> {
  return setPreference(db, 'myPages', on ? 'on' : 'off');
}
