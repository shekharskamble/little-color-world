import { useFocusEffect } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useMemo, useState, useSyncExternalStore } from 'react';

import { contentRevision, subscribeContent } from '../../content/registry';
import type { PackMode } from '../../content/schema/pack';
import { loadNewBadges, markItemSeen, type NewBadges } from '../../persistence/contentRepository';
import { newFirst } from './newFirst';

export { newFirst };

const NONE: NewBadges = { themes: new Map(), pages: new Set(), recent: new Map(), items: new Set(), recentItems: new Map() };

/** Changes whenever downloaded content changes, so catalog screens re-read the registry. */
export function useContentRevision(): number {
  return useSyncExternalStore(subscribeContent, contentRevision);
}

/** The NEW badges, re-read each time the screen gains focus and whenever new content arrives. */
export function useNewBadges(): NewBadges {
  const db = useSQLiteContext();
  const revision = useContentRevision();
  const [badges, setBadges] = useState<NewBadges>(NONE);
  useFocusEffect(
    useCallback(() => {
      let cancelled = false;
      loadNewBadges(db)
        .then((b) => !cancelled && setBadges(b))
        .catch((e: unknown) => console.warn('Could not load NEW badges', e));
      return () => {
        cancelled = true;
      };
      // `revision` re-runs this when a pack installs while the screen is open.
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [db, revision]),
  );
  return badges;
}

/**
 * An activity's picker list with downloaded pictures first and NEW on the ones not opened yet (like a theme's pages).
 * Call `opened` when a card is tapped. Re-renders when a pack installs, so pass the activity's list as it is now.
 */
export function useNewItems<T extends { id: string }>(
  mode: PackMode,
  items: readonly T[],
): { items: T[]; isNew: (id: string) => boolean; opened: (id: string) => void } {
  const db = useSQLiteContext();
  const badges = useNewBadges();
  const ordered = useMemo(() => newFirst(items, (i) => `${mode}:${i.id}`, badges.recentItems), [items, badges, mode]);
  const isNew = useCallback((id: string) => badges.items.has(`${mode}:${id}`), [badges, mode]);
  const opened = useCallback(
    (id: string) => {
      if (badges.items.has(`${mode}:${id}`)) markItemSeen(db, `${mode}:${id}`).catch((e: unknown) => console.warn('Could not clear NEW badge', e));
    },
    [badges, db, mode],
  );
  return { items: ordered, isNew, opened };
}
