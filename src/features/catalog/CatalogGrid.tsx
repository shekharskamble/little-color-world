import { router, useFocusEffect } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useMemo, useState } from 'react';
import { StyleSheet, Text } from 'react-native';

import { themeTitle } from '@/i18n';
import { MY_PAGES_THEME, themeCover } from '@/content/registry';
import type { Theme } from '@/content/schema/page';
import type { Artwork } from '@/engine/coloring/history';
import { findInProgressColoring } from '@/persistence/artworkRepository';
import { PageThumbnail } from '@/render/PageThumbnail';
import { CatalogCard } from '@/ui/CatalogCard';
import { PickerGrid } from '@/ui/PickerGrid';

/**
 * The theme picker: a scrolling grid of theme cards, the same size and layout as the other pickers (owner 2026-11-29,
 * replacing the paged grid with ▲ ▼ buttons). Each card shows its cover picture and name.
 */
export function CatalogGrid({ themes, newThemeIds }: { themes: readonly Theme[]; newThemeIds?: ReadonlyMap<string, number> }) {
  return (
    <PickerGrid labeled>
      {themes.map((t) => (
        <ThemeCard key={t.id} theme={t} isNew={newThemeIds?.has(t.id) ?? false} />
      ))}
    </PickerGrid>
  );
}

function ThemeCard({ theme, isNew }: { theme: Theme; isNew: boolean }) {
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
      style={styles.card}
    >
      {cover ? (
        <PageThumbnail page={cover} fills={progress?.fills} strokes={progress?.strokes} fit="content" style={styles.thumb} />
      ) : theme.id === MY_PAGES_THEME.id ? (
        // My Pages before any page is made: its crayon, so the card is not blank.
        <Text style={styles.glyph} accessible={false}>
          {theme.emoji}
        </Text>
      ) : undefined}
    </CatalogCard>
  );
}

const styles = StyleSheet.create({
  card: { width: '100%', height: '100%' },
  thumb: { flex: 1, alignSelf: 'stretch' },
  glyph: { fontSize: 88, textAlign: 'center' },
});
