import type { ManifestSeason } from '../../content/schema/pack';
import { Season } from '../../content/schema/season';
import { LIMITS, type ContentSource } from './config';
import type { FetchBytes } from './updater';
import { checkFile, compareVersions, ContentError, contentUrl, parseJson } from './verify';

/** Where downloaded seasons live: one `<id>.json` per season. An interface so the sync can be tested without a device. */
export interface SeasonFiles {
  list(): Promise<{ id: string; bytes: Uint8Array }[]>;
  write(id: string, bytes: Uint8Array): Promise<void>;
  remove(id: string): void;
}

/** Reads the downloaded seasons. A file that no longer parses is deleted (the next check downloads it again). */
export async function loadSavedSeasons(files: SeasonFiles): Promise<Season[]> {
  const seasons: Season[] = [];
  for (const f of await files.list()) {
    const parsed = safeSeason(f.bytes, f.id);
    if (parsed && parsed.id === f.id) seasons.push(parsed);
    else files.remove(f.id);
  }
  return seasons;
}

export type SeasonSyncDeps = {
  files: SeasonFiles;
  fetchBytes: FetchBytes;
  source: ContentSource;
  appVersion: string;
};

/**
 * Makes the device's downloaded seasons match the signed manifest: downloads new or changed ones (size and SHA-256
 * pinned by the manifest, then the full schema), and deletes the ones the manifest no longer lists, which is how the
 * owner switches a season off early. A season this app version is too old for is skipped. A failed download keeps
 * the copy already on the device. Returns the seasons now on the device.
 */
export async function syncSeasons(
  deps: SeasonSyncDeps,
  entries: readonly ManifestSeason[],
): Promise<{ seasons: Season[]; failed: { seasonId: string; reason: string }[] }> {
  const saved = new Map((await loadSavedSeasons(deps.files)).map((s) => [s.id, s]));
  const seasons: Season[] = [];
  const failed: { seasonId: string; reason: string }[] = [];
  for (const entry of entries) {
    const have = saved.get(entry.id);
    if (compareVersions(entry.minAppVersion, deps.appVersion) > 0) {
      if (have) seasons.push(have);
      continue;
    }
    if (have?.version === entry.version) {
      seasons.push(have);
      continue;
    }
    try {
      if (entry.bytes > LIMITS.seasonBytes) throw new ContentError(`${entry.path} is too big`);
      const bytes = await deps.fetchBytes(contentUrl(deps.source, entry.path), entry.bytes);
      checkFile(bytes, entry, entry.path);
      const season = safeSeason(bytes, entry.path);
      if (!season) throw new ContentError(`${entry.path} does not match the schema`);
      if (season.id !== entry.id || season.version !== entry.version) throw new ContentError(`${entry.path} is for another season`);
      await deps.files.write(entry.id, bytes);
      seasons.push(season);
    } catch (e) {
      failed.push({ seasonId: entry.id, reason: e instanceof Error ? e.message : String(e) });
      if (have) seasons.push(have);
    }
  }
  for (const id of saved.keys()) if (!entries.some((e) => e.id === id)) deps.files.remove(id);
  return { seasons, failed };
}

function safeSeason(bytes: Uint8Array, what: string): Season | null {
  try {
    const parsed = Season.safeParse(parseJson(bytes, what));
    return parsed.success ? parsed.data : null;
  } catch {
    return null;
  }
}
