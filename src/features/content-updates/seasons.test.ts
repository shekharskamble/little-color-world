/** @jest-environment node */
import christmasJson from '../../../content/seasons/christmas.json';
import type { ManifestSeason } from '../../content/schema/pack';
import { contentSource } from './config';
import { loadSavedSeasons, syncSeasons, type SeasonFiles, type SeasonSyncDeps } from './seasons';
import { sha256Hex } from './verify';

const enc = (s: string) => new TextEncoder().encode(s);
const source = contentSource(false);

function seasonFile(id: string, version: number, extra: object = {}): Uint8Array {
  return enc(JSON.stringify({ ...christmasJson, id, version, ...extra }));
}

/** A CDN holding the given season files; returns manifest entries for them. */
function cdn(seasons: { id: string; version: number; bytes?: Uint8Array; minAppVersion?: string }[]) {
  const files = new Map<string, Uint8Array>();
  const entries: ManifestSeason[] = seasons.map((s) => {
    const bytes = s.bytes ?? seasonFile(s.id, s.version);
    const path = `seasons/${s.id}/${s.version}/season.json`;
    files.set(source.baseUrl + path, bytes);
    return { id: s.id, version: s.version, minAppVersion: s.minAppVersion ?? '0.1.0', path, sha256: sha256Hex(bytes), bytes: bytes.length };
  });
  return { files, entries };
}

function memoryFiles(initial: Record<string, Uint8Array> = {}): SeasonFiles & { saved: Map<string, Uint8Array> } {
  const saved = new Map(Object.entries(initial));
  return {
    saved,
    async list() {
      return [...saved].map(([id, bytes]) => ({ id, bytes }));
    },
    async write(id, bytes) {
      saved.set(id, bytes);
    },
    remove(id) {
      saved.delete(id);
    },
  };
}

function deps(files: SeasonFiles, served: Map<string, Uint8Array>, fetched: string[] = []): SeasonSyncDeps {
  return {
    files,
    source,
    appVersion: '1.0.0',
    fetchBytes: async (url) => {
      fetched.push(url);
      const bytes = served.get(url);
      if (!bytes) throw new Error(`404 ${url}`);
      return bytes;
    },
  };
}

describe('syncSeasons', () => {
  it('downloads a new season and keeps it', async () => {
    const files = memoryFiles();
    const { files: served, entries } = cdn([{ id: 'easter', version: 1 }]);
    const r = await syncSeasons(deps(files, served), entries);
    expect(r.failed).toEqual([]);
    expect(r.seasons.map((s) => s.id)).toEqual(['easter']);
    expect([...files.saved.keys()]).toEqual(['easter']);
  });

  it('does not download a season it already has at that version', async () => {
    const files = memoryFiles({ easter: seasonFile('easter', 2) });
    const { files: served, entries } = cdn([{ id: 'easter', version: 2 }]);
    const fetched: string[] = [];
    const r = await syncSeasons(deps(files, served, fetched), entries);
    expect(fetched).toEqual([]);
    expect(r.seasons[0]?.version).toBe(2);
  });

  it('replaces an older copy with a newer version', async () => {
    const files = memoryFiles({ easter: seasonFile('easter', 1) });
    const { files: served, entries } = cdn([{ id: 'easter', version: 2 }]);
    const r = await syncSeasons(deps(files, served), entries);
    expect(r.seasons[0]?.version).toBe(2);
    expect((await loadSavedSeasons(files))[0]?.version).toBe(2);
  });

  it('removes a season the manifest no longer lists (switching it off)', async () => {
    const files = memoryFiles({ easter: seasonFile('easter', 1) });
    const r = await syncSeasons(deps(files, new Map()), []);
    expect(r.seasons).toEqual([]);
    expect(files.saved.size).toBe(0);
  });

  it('refuses a file whose checksum does not match and keeps the copy it had', async () => {
    const files = memoryFiles({ easter: seasonFile('easter', 1) });
    const { files: served, entries } = cdn([{ id: 'easter', version: 2 }]);
    served.set(source.baseUrl + entries[0]!.path, seasonFile('easter', 2, { name: 'tampered' }));
    const r = await syncSeasons(deps(files, served), entries);
    expect(r.failed[0]?.reason).toMatch(/bytes|checksum/);
    expect(r.seasons[0]?.version).toBe(1);
  });

  it('refuses a season that does not match the schema', async () => {
    const files = memoryFiles();
    const { files: served, entries } = cdn([{ id: 'easter', version: 1, bytes: seasonFile('easter', 1, { effect: 'fireworks' }) }]);
    const r = await syncSeasons(deps(files, served), entries);
    expect(r.failed[0]?.reason).toMatch(/schema/);
    expect(files.saved.size).toBe(0);
  });

  it('refuses a file that holds another season', async () => {
    const files = memoryFiles();
    const { files: served, entries } = cdn([{ id: 'easter', version: 1, bytes: seasonFile('spring', 1) }]);
    const r = await syncSeasons(deps(files, served), entries);
    expect(r.failed[0]?.reason).toMatch(/another season/);
  });

  it('skips a season this app version is too old for, without fetching it', async () => {
    const files = memoryFiles();
    const { files: served, entries } = cdn([{ id: 'easter', version: 1, minAppVersion: '9.0.0' }]);
    const fetched: string[] = [];
    const r = await syncSeasons(deps(files, served, fetched), entries);
    expect(fetched).toEqual([]);
    expect(r.seasons).toEqual([]);
  });

  it('deletes a saved file that no longer parses', async () => {
    const files = memoryFiles({ easter: enc('{"half":') });
    expect(await loadSavedSeasons(files)).toEqual([]);
    expect(files.saved.size).toBe(0);
  });
});
