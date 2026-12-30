import { useSyncExternalStore } from 'react';
import { z } from 'zod';

import { addDay, addFinished, hideCard, localDay, mayAskRating, NEW_GROWN_UPS, showsCard, type GrownUps } from '@/engine/grownUpsCard';
import { getPreference, setPreference } from '@/persistence/preferencesRepository';
import type { SqlDatabase } from '@/persistence/sql';

/**
 * The count behind Home's "For grown-ups" card (src/engine/grownUpsCard.ts), kept in the `preferences` table. It never
 * leaves the device. A failure to read or save only means the card shows later, so it is logged and play goes on.
 */
const Saved = z.object({
  finished: z.number(),
  counted: z.array(z.string()),
  days: z.array(z.string()),
  hides: z.number(),
  hiddenUntil: z.number(),
  opened: z.boolean(),
  askedVersion: z.string().nullable(),
});

let db: SqlDatabase | null = null;
let state: GrownUps = NEW_GROWN_UPS;
const listeners = new Set<() => void>();

function update(next: GrownUps) {
  if (next === state) return;
  state = next;
  listeners.forEach((l) => l());
  if (db) setPreference(db, 'grownUps', JSON.stringify(next)).catch((e: unknown) => console.warn('Could not save the grown-ups card', e));
}

function parse(text: string | null): GrownUps {
  if (text === null) return NEW_GROWN_UPS;
  try {
    const saved = Saved.safeParse(JSON.parse(text));
    return saved.success ? saved.data : NEW_GROWN_UPS;
  } catch {
    return NEW_GROWN_UPS;
  }
}

/** Reads the saved count before Home is drawn, so the card never pops in, and counts today. */
export async function loadGrownUps(database: SqlDatabase): Promise<void> {
  state = parse(await getPreference(database, 'grownUps'));
  db = database;
  noteDay();
}

/** The app is in use today (at launch and each time it comes back to the front). */
export function noteDay(now = new Date()): void {
  update(addDay(state, localDay(now)));
}

/** A child finished something. `key` for a picture that counts only once (Color and Draw). */
export function noteFinished(key?: string): void {
  update(addFinished(state, key));
}

export const hideGrownUpsCard = (now = Date.now()): void => update(hideCard(state, now));

/** A grown-up passed the gate while the card showed. */
export const grownUpsCardOpened = (): void => update({ ...state, opened: true });

/** True once per app version for a settled family, and remembers that it asked. */
export function takeRatingTurn(version: string): boolean {
  if (!mayAskRating(state, version)) return false;
  update({ ...state, askedVersion: version });
  return true;
}

const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => void listeners.delete(l);
};

export function useGrownUpsCard(): boolean {
  return useSyncExternalStore(subscribe, () => showsCard(state, Date.now()));
}
