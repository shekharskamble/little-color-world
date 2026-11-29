import { z } from 'zod';

import type { SqlDatabase } from './sql';

/**
 * Progress in the short activities, one row per item (migration 3): where the child got to, saved as they play so the
 * item reopens where they stopped, and whether they have ever finished it. `completed` stays set once reached, even if
 * they play the item again (as with tracing), so the picture list keeps its check.
 */
export type ActivityId = 'reveal' | 'dots' | 'puzzle';

/** Magic Reveal: the rubs so far, each page-unit points flattened as [x0, y0, x1, y1, …], whole numbers. */
const RevealState = z.object({ v: z.literal(1), rubs: z.array(z.array(z.number())) });
/** Picture Puzzle: finished pictures only; the state just says how many pieces it was done in. */
const PuzzleState = z.object({ v: z.literal(1), pieces: z.number() });
/** Dot to Dot: how many dots are joined. */
const DotsState = z.object({ v: z.literal(1), joined: z.number() });

export type RevealProgress = { rubs: number[][] };
export type DotsProgress = { joined: number };
/** `state` is null when nothing usable was saved, or it was saved for another version of the item. */
export type Saved<T> = { state: T | null; completed: boolean };

async function save(db: SqlDatabase, activity: ActivityId, itemId: string, version: number, state: unknown, completed: boolean, now: number) {
  await db.runAsync(
    `INSERT INTO activity_progress (activity, item_id, item_version, state_json, completed, updated_at)
     VALUES (?, ?, ?, ?, ?, ?)
     ON CONFLICT(activity, item_id) DO UPDATE SET item_version = excluded.item_version, state_json = excluded.state_json,
       completed = MAX(activity_progress.completed, excluded.completed), updated_at = excluded.updated_at`,
    activity,
    itemId,
    version,
    JSON.stringify(state),
    completed ? 1 : 0,
    now,
  );
}

type Row = { item_id: string; item_version: number; state_json: string; completed: number };

async function load<T>(db: SqlDatabase, activity: ActivityId, itemId: string, version: number, parse: (raw: unknown) => T | null): Promise<Saved<T> | null> {
  const row = await db.getFirstAsync<Row>(
    `SELECT item_id, item_version, state_json, completed FROM activity_progress WHERE activity = ? AND item_id = ?`,
    activity,
    itemId,
  );
  return row ? toSaved(row, version, parse) : null;
}

/** Every item's row for one activity, by item id; `versions` gives each item's current version. */
async function loadAll<T>(
  db: SqlDatabase,
  activity: ActivityId,
  versions: ReadonlyMap<string, number>,
  parse: (raw: unknown) => T | null,
): Promise<Map<string, Saved<T>>> {
  const rows = await db.getAllAsync<Row>(`SELECT item_id, item_version, state_json, completed FROM activity_progress WHERE activity = ?`, activity);
  return new Map(rows.map((r) => [r.item_id, toSaved(r, versions.get(r.item_id) ?? -1, parse)]));
}

function toSaved<T>(row: Row, version: number, parse: (raw: unknown) => T | null): Saved<T> {
  let state: T | null = null;
  if (row.item_version === version) {
    try {
      state = parse(JSON.parse(row.state_json));
    } catch {
      state = null;
    }
  }
  return { state, completed: row.completed === 1 };
}

const parseReveal = (raw: unknown): RevealProgress | null => {
  const p = RevealState.safeParse(raw);
  return p.success ? { rubs: p.data.rubs.filter((r) => r.length >= 2 && r.length % 2 === 0) } : null;
};
const parseDots = (raw: unknown): DotsProgress | null => {
  const p = DotsState.safeParse(raw);
  return p.success ? { joined: p.data.joined } : null;
};

export function saveReveal(db: SqlDatabase, itemId: string, version: number, progress: RevealProgress, completed: boolean, now = Date.now()) {
  const rubs = progress.rubs.map((r) => r.map(Math.round));
  return save(db, 'reveal', itemId, version, { v: 1, rubs }, completed, now);
}
export const loadReveal = (db: SqlDatabase, itemId: string, version: number) => load(db, 'reveal', itemId, version, parseReveal);
export const loadReveals = (db: SqlDatabase, versions: ReadonlyMap<string, number>) => loadAll(db, 'reveal', versions, parseReveal);

export function saveDots(db: SqlDatabase, itemId: string, version: number, progress: DotsProgress, completed: boolean, now = Date.now()) {
  return save(db, 'dots', itemId, version, { v: 1, joined: progress.joined }, completed, now);
}
export const loadDots = (db: SqlDatabase, itemId: string, version: number) => load(db, 'dots', itemId, version, parseDots);
export const loadAllDots = (db: SqlDatabase, versions: ReadonlyMap<string, number>) => loadAll(db, 'dots', versions, parseDots);

export type PuzzleProgress = { pieces: number };
const parsePuzzle = (raw: unknown): PuzzleProgress | null => {
  const p = PuzzleState.safeParse(raw);
  return p.success ? { pieces: p.data.pieces } : null;
};
/** Only a finished puzzle is saved (as with Dot to Dot): it gets a check in the list. */
export function savePuzzleDone(db: SqlDatabase, itemId: string, version: number, pieces: number, now = Date.now()) {
  return save(db, 'puzzle', itemId, version, { v: 1, pieces }, true, now);
}
export const loadPuzzles = (db: SqlDatabase, versions: ReadonlyMap<string, number>) => loadAll(db, 'puzzle', versions, parsePuzzle);
