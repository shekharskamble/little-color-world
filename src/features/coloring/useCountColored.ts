import { useEffect, useRef } from 'react';

import type { ColoringPage } from '@/content/schema/page';
import { DRAWINGS_THEME } from '@/content/registry';
import { requiredRegionIds } from '@/engine/coloring/completion';
import type { ColoringState } from '@/engine/coloring/history';
import { countsAsColored } from '@/engine/grownUpsCard';
import { noteFinished } from '@/features/settings/grownUps';

/**
 * Counts a coloured picture or drawing when the child leaves it (src/engine/grownUpsCard.ts), if they coloured enough
 * and did some of it on this visit. Each picture counts once.
 */
export function useCountColored(page: ColoringPage, state: ColoringState): void {
  const latest = useRef(state);
  useEffect(() => {
    latest.current = state;
  }, [state]);
  useEffect(
    () => () => {
      // The newest state on purpose: this runs as the screen goes away.
      const { revision, fills, strokes } = latest.current;
      if (revision === 0) return;
      const colored = new Set([...Object.keys(fills), ...strokes.map((s) => s.regionId)]);
      if (countsAsColored(colored, requiredRegionIds(page), page.themeId === DRAWINGS_THEME.id)) noteFinished(`color:${page.id}`);
    },
    [page],
  );
}
