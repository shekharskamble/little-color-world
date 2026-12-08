import christmasJson from '../../content/seasons/christmas.json';
import halloweenJson from '../../content/seasons/halloween.json';
import lunarNewYearJson from '../../content/seasons/lunar-new-year.json';
import { mergeSeasons, Season } from './schema/season';

/**
 * Seasonal backdrops (src/content/schema/season.ts). Built-in seasons ship in the app so they work offline and
 * without the CDN; downloaded ones (src/features/content-updates/seasons.ts) add to them or replace them by id.
 */
export const BUILT_IN_SEASONS: readonly Season[] = [christmasJson, lunarNewYearJson, halloweenJson].map((s) => Season.parse(s));

let downloaded: readonly Season[] = [];
let all: readonly Season[] = BUILT_IN_SEASONS;
const listeners = new Set<() => void>();

export function setDownloadedSeasons(seasons: readonly Season[]): void {
  downloaded = seasons;
  all = mergeSeasons(BUILT_IN_SEASONS, downloaded);
  for (const l of listeners) l();
}

/** Every season the app knows (built-in merged with downloaded). Stable between changes, for useSyncExternalStore. */
export function allSeasons(): readonly Season[] {
  return all;
}

export function subscribeSeasons(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}
