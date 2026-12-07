import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useMemo, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { S, pageTitle, themeTitle } from '@/i18n';
import { getTheme, listPages } from '@/content/registry';
import type { Artwork } from '@/engine/coloring/history';
import { newFirst, useContentRevision, useNewBadges } from '@/features/content-updates/newBadges';
import { findInProgressColoring } from '@/persistence/artworkRepository';
import { markPageSeen, markThemeSeen } from '@/persistence/contentRepository';
import { PageThumbnail } from '@/render/PageThumbnail';
import { CatalogCard } from '@/ui/CatalogCard';
import { IconButton } from '@/ui/IconButton';
import { RainbowTitle } from '@/ui/RainbowTitle';
import { Screen } from '@/ui/Screen';
import { colors, roundedFont } from '@/ui/tokens';
import { PickerGrid } from '@/ui/PickerGrid';
import { useMenuMusic } from '@/features/music/useMenuMusic';

export default function PageSelection() {
  useMenuMusic();
  const { themeId } = useLocalSearchParams<{ themeId: string }>();
  const db = useSQLiteContext();
  const revision = useContentRevision();
  const badges = useNewBadges();
  const theme = getTheme(themeId);
  // Pictures that downloaded recently come first; the NEW badge stays until each one is opened.
  // eslint-disable-next-line react-hooks/exhaustive-deps -- `revision` re-reads the registry after a download
  const pages = useMemo(() => newFirst(listPages(themeId), (p) => p.id, badges.recent), [themeId, badges, revision]);
  const accent = theme?.color ?? colors.accent;
  const [progress, setProgress] = useState<Record<string, Artwork>>({});

  // Opening the theme clears its NEW badge in the picker.
  useFocusEffect(
    useCallback(() => {
      markThemeSeen(db, themeId).catch((e: unknown) => console.warn('Could not clear NEW badge', e));
    }, [db, themeId]),
  );

  // Thumbnails show the child's unfinished work so they recognise "their" picture.
  useFocusEffect(
    useCallback(() => {
      let cancelled = false;
      Promise.all(
        pages.map(async (p) => {
          const saved = await findInProgressColoring(db, p.id);
          return [p.id, { fills: saved?.fills ?? {}, strokes: saved?.strokes ?? [] }] as const;
        }),
      )
        .then((entries) => !cancelled && setProgress(Object.fromEntries(entries)))
        .catch((e: unknown) => console.warn('Could not load progress', e));
      return () => {
        cancelled = true;
      };
    }, [db, pages]),
  );

  return (
    <Screen>
      <View style={styles.header}>
        <IconButton icon="back" accessibilityLabel={S.say.back} onPress={() => router.dismissTo('/themes')} />
        <RainbowTitle title={theme ? themeTitle(theme) : ''} />
        <View style={styles.headerSpacer} />
      </View>
      {pages.length === 0 ? (
        // Stub: no bundled pages for this theme yet (artwork pipeline, Phase 3). Shown openly, never as a broken screen.
        <View style={styles.empty}>
          <CatalogCard label={S.say.noPictures} hideLabel accent={accent} onPress={() => router.dismissTo('/themes')} style={styles.card} />
          <Text style={styles.emptyText}>New pictures are coming soon</Text>
        </View>
      ) : (
        // Scrolls once a theme has more than two rows (Shapes has 30 pages).
        <PickerGrid share={0.29}>
          {pages.map((p) => (
            <CatalogCard
              key={p.id}
              label={pageTitle(p)}
              hideLabel
              bleed
              accent={accent}
              isNew={badges.pages.has(p.id)}
              onPress={() => {
                markPageSeen(db, p.id).catch((e: unknown) => console.warn('Could not clear NEW badge', e));
                router.push({ pathname: '/color/[pageId]', params: { pageId: p.id } });
              }}
              style={styles.card}
            >
              <PageThumbnail page={p} fills={progress[p.id]?.fills} strokes={progress[p.id]?.strokes} fit="cover" style={styles.thumb} />
            </CatalogCard>
          ))}
        </PickerGrid>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between' },
  headerSpacer: { width: 80 }, // mirrors the back button so the title stays centered
  card: { width: '100%', height: '100%' },
  thumb: { flex: 1, alignSelf: 'stretch' },
  empty: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 20, paddingBottom: 48 },
  emptyText: { fontFamily: roundedFont, fontSize: 24, fontWeight: '800', color: colors.inkSoft },
});
