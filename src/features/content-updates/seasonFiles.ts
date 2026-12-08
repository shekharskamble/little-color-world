import { Directory, File, Paths } from 'expo-file-system';

import type { SeasonFiles } from './seasons';

const DIR = ['content', 'seasons'] as const;

/** documentDirectory/content/seasons/<id>.json. A half-written file fails to parse at the next launch and is replaced. */
export const fileSystemSeasonFiles: SeasonFiles = {
  async list() {
    const dir = new Directory(Paths.document, ...DIR);
    if (!dir.exists) return [];
    const out: { id: string; bytes: Uint8Array }[] = [];
    for (const f of dir.list()) {
      if (!(f instanceof File) || !f.name.endsWith('.json')) continue;
      out.push({ id: f.name.slice(0, -'.json'.length), bytes: await f.bytes() });
    }
    return out;
  },
  async write(id, bytes) {
    const dir = new Directory(Paths.document, ...DIR);
    dir.create({ intermediates: true, idempotent: true });
    const file = new File(dir, `${id}.json`);
    if (file.exists) file.delete();
    await file.write(bytes);
  },
  remove(id) {
    const file = new File(Paths.document, ...DIR, `${id}.json`);
    if (file.exists) file.delete();
  },
};
