import { router, useFocusEffect } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useMemo, useRef, useState } from 'react';
import {
  ScrollView,
  StyleSheet,
  View,
  type LayoutChangeEvent,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
  type ScrollViewInstance,
} from 'react-native';

import { S, themeTitle } from '@/i18n';
import { themeCover } from '@/content/registry';
import type { Theme } from '@/content/schema/page';
import type { Artwork } from '@/engine/coloring/history';
import { findInProgressColoring } from '@/persistence/artworkRepository';
import { PageThumbnail } from '@/render/PageThumbnail';
import { CatalogCard } from '@/ui/CatalogCard';
import { IconButton } from '@/ui/IconButton';

import { CARDS_PER_PAGE, CATALOG_COLUMNS, CATALOG_ROWS, chunk, clampPage } from './paging';

const COLUMN_GAP = 36;
const ROW_GAP = 16;
/** Card width / height (picture box plus the pill's lower half). */
const CARD_ASPECT = 1.5;
/** CatalogCard's box includes room for the pill; it pokes out a few points more. */
const PILL_OVERHANG = 4;
/**
 * Empty space kept around the grid inside each page. The ScrollView clips at its edges, so without it the card
 * shadows (and the NEW badge) get cut off in a hard line, and a neighbouring page's shadow shows at the edge.
 */
const SHADOW_MARGIN = 24;

/**
 * Vertically paged catalog: 3×3 cards per page, swipe up and down or tap the big ▲ ▼ buttons at the bottom right
 * (owner 2026-11-27). The buttons dim (rather than disappear) at either end so the layout never jumps.
 */
export function CatalogPager({ themes, newThemeIds }: { themes: readonly Theme[]; newThemeIds?: ReadonlyMap<string, number> }) {
  const pages = useMemo(() => chunk(themes, CARDS_PER_PAGE), [themes]);
  const scroller = useRef<ScrollViewInstance>(null);
  const [viewport, setViewport] = useState({ width: 0, height: 0 });
  const [page, setPage] = useState(0);
  const goTo = (target: number) => {
    const next = clampPage(target, pages.length);
    setPage(next);
    scroller.current?.scrollTo({ y: next * viewport.height, animated: true });
  };
  const onSwipeEnd = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    if (viewport.height > 0) setPage(clampPage(Math.round(e.nativeEvent.contentOffset.y / viewport.height), pages.length));
  };
  const onLayout = (e: LayoutChangeEvent) => setViewport({ width: e.nativeEvent.layout.width, height: e.nativeEvent.layout.height });

  // The biggest card that fits three across and three down.
  const byWidth = (viewport.width - SHADOW_MARGIN * 2 - COLUMN_GAP * (CATALOG_COLUMNS - 1)) / CATALOG_COLUMNS;
  const byHeight = ((viewport.height - SHADOW_MARGIN * 2 - ROW_GAP * (CATALOG_ROWS - 1)) / CATALOG_ROWS - PILL_OVERHANG) * CARD_ASPECT;
  const cardWidth = Math.max(0, Math.min(byWidth, byHeight));
  const gridWidth = cardWidth * CATALOG_COLUMNS + COLUMN_GAP * (CATALOG_COLUMNS - 1);

  return (
    <View style={styles.row}>
      <View style={styles.viewport} onLayout={onLayout}>
        {viewport.width > 0 && (
          <ScrollView ref={scroller} pagingEnabled showsVerticalScrollIndicator={false} onMomentumScrollEnd={onSwipeEnd}>
            {pages.map((group, i) => (
              <View key={i} style={[styles.page, viewport]}>
                <View style={[styles.grid, { width: gridWidth }]}>
                  {group.map((t) => (
                    <ThemeCard key={t.id} theme={t} width={cardWidth} isNew={newThemeIds?.has(t.id) ?? false} />
                  ))}
                </View>
              </View>
            ))}
          </ScrollView>
        )}
      </View>
      <View style={styles.arrows}>
        <IconButton icon="up" tone="orange" accessibilityLabel={S.say.previousThemes} disabled={page === 0} onPress={() => goTo(page - 1)} />
        <IconButton icon="down" tone="orange" accessibilityLabel={S.say.moreThemes} disabled={page >= pages.length - 1} onPress={() => goTo(page + 1)} />
      </View>
    </View>
  );
}

function ThemeCard({ theme, width, isNew }: { theme: Theme; width: number; isNew: boolean }) {
  const cover = useMemo(() => themeCover(theme), [theme]);
  const db = useSQLiteContext();
  const [progress, setProgress] = useState<Artwork | null>(null);

  // The cover shows the child's unfinished work on that picture, like the page grid does.
  useFocusEffect(
    useCallback(() => {
      if (!cover) return;
      let cancelled = false;
      findInProgressColoring(db, cover.id)
        .then((saved) => !cancelled && setProgress(saved ? { fills: saved.fills, strokes: saved.strokes } : null))
        .catch((e: unknown) => console.warn('Could not load cover progress', e));
      return () => {
        cancelled = true;
      };
    }, [db, cover]),
  );

  return (
    <CatalogCard
      label={themeTitle(theme)}
      accent={theme.color}
      isNew={isNew}
      // A coloured-in background runs to the card's border instead of sitting in a white frame.
      bleed={progress?.fills.background !== undefined}
      onPress={() => router.push({ pathname: '/themes/[themeId]', params: { themeId: theme.id } })}
      style={{ width, aspectRatio: CARD_ASPECT }}
    >
      {cover ? <PageThumbnail page={cover} fills={progress?.fills} strokes={progress?.strokes} fit="content" style={styles.thumb} /> : undefined}
    </CatalogCard>
  );
}

const styles = StyleSheet.create({
  row: { flex: 1, flexDirection: 'row', gap: 16, paddingBottom: 24 },
  // The ▲ ▼ buttons, stacked at the bottom right.
  arrows: { justifyContent: 'flex-end', gap: 16 },
  viewport: { flex: 1, alignSelf: 'stretch' },
  page: { alignItems: 'center', justifyContent: 'center' },
  // Left-aligned so a part-filled row keeps the grid columns.
  grid: { flexDirection: 'row', flexWrap: 'wrap', columnGap: COLUMN_GAP, rowGap: ROW_GAP, justifyContent: 'flex-start' },
  thumb: { flex: 1, alignSelf: 'stretch' },
});
