/**
 * When Home shows its quiet "For grown-ups" card (docs/UX.md "For grown-ups card", owner 2026-12-30). Pure rules: the
 * card waits until a child has really used the app, a grown-up can hide it, and it goes for good once one has followed it.
 */

/** Things finished, in any mix of activities. */
export const FINISHED_NEEDED = 5;
/** Different days the app was used on. */
export const DAYS_NEEDED = 3;
/** Hidden with ✕, it stays away this long. */
export const HIDE_DAYS = 14;
/** How many times it comes back after being hidden. */
export const MAX_RETURNS = 3;
/** Parts of a picture to colour before it counts (a picture with fewer parts counts when all are coloured). */
export const PARTS_NEEDED = 5;

const DAY_MS = 24 * 60 * 60 * 1000;

export type GrownUps = {
  /** Things finished so far; stops at FINISHED_NEEDED. */
  finished: number;
  /** Coloured pictures and drawings already counted, so going back to one never counts twice. */
  counted: readonly string[];
  /** The days the app was used (YYYY-MM-DD, local); stops at DAYS_NEEDED. */
  days: readonly string[];
  hides: number;
  /** Hidden until this time (ms), 0 when not hidden. */
  hiddenUntil: number;
  /** A grown-up opened Settings while it showed: never again. */
  opened: boolean;
  /** The app version Apple's rating prompt was last asked for in. */
  askedVersion: string | null;
};

export const NEW_GROWN_UPS: GrownUps = { finished: 0, counted: [], days: [], hides: 0, hiddenUntil: 0, opened: false, askedVersion: null };

/** Something was finished. `key` names a picture that counts only once; activities with a real ending pass none. */
export function addFinished(s: GrownUps, key?: string): GrownUps {
  if (s.finished >= FINISHED_NEEDED) return s;
  if (key === undefined) return { ...s, finished: s.finished + 1 };
  if (s.counted.includes(key)) return s;
  return { ...s, finished: s.finished + 1, counted: [...s.counted, key] };
}

export function localDay(now: Date): string {
  const two = (n: number) => String(n).padStart(2, '0');
  return `${now.getFullYear()}-${two(now.getMonth() + 1)}-${two(now.getDate())}`;
}

export function addDay(s: GrownUps, day: string): GrownUps {
  return s.days.length >= DAYS_NEEDED || s.days.includes(day) ? s : { ...s, days: [...s.days, day] };
}

/** The family has really used the app: enough finished, on enough days. */
export function isSettledIn(s: GrownUps): boolean {
  return s.finished >= FINISHED_NEEDED && s.days.length >= DAYS_NEEDED;
}

export function showsCard(s: GrownUps, now: number): boolean {
  return isSettledIn(s) && !s.opened && s.hides <= MAX_RETURNS && now >= s.hiddenUntil;
}

export function hideCard(s: GrownUps, now: number): GrownUps {
  return { ...s, hides: s.hides + 1, hiddenUntil: now + HIDE_DAYS * DAY_MS };
}

/** Apple's rating prompt is asked for once per app version, and only for a family that has settled in. */
export function mayAskRating(s: GrownUps, version: string): boolean {
  return isSettledIn(s) && s.askedVersion !== version;
}

/**
 * Has a child coloured enough of a picture for it to count? Their own drawing counts with any part coloured, since the
 * drawing is their work too.
 */
export function countsAsColored(colored: ReadonlySet<string>, required: readonly string[], isDrawing: boolean): boolean {
  if (colored.size === 0) return false;
  if (isDrawing) return true;
  return colored.size >= PARTS_NEEDED || (required.length > 0 && required.every((id) => colored.has(id)));
}
