import { contentRevision, installedItems } from './registry';
import type { PackMode, PackModes } from './schema/pack';

/**
 * An activity's pictures: the bundled entries plus those from downloaded packs, by `order`. Re-sorted only when
 * downloaded content changes, so screens can call it on every render and get the same array back.
 */
export function modeList<M extends PackMode>(mode: M, bundled: readonly PackModes[M][number][]): () => readonly PackModes[M][number][] {
  let revision = -1;
  let list: readonly PackModes[M][number][] = bundled;
  return () => {
    const now = contentRevision();
    if (now !== revision) {
      revision = now;
      list = [...bundled, ...(installedItems(mode) as readonly PackModes[M][number][])].sort((a, b) => a.order - b.order);
    }
    return list;
  };
}
