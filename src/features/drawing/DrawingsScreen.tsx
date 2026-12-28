import { router, useFocusEffect } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useMemo, useState, useSyncExternalStore } from 'react';
import { StyleSheet, View } from 'react-native';

import { S } from '@/i18n';
import { contentRevision, DRAWINGS_THEME, listPages, subscribeContent } from '@/content/registry';
import type { Artwork } from '@/engine/coloring/history';
import { useMenuMusic } from '@/features/music/useMenuMusic';
import { findInProgressColoring } from '@/persistence/artworkRepository';
import { PageThumbnail } from '@/render/PageThumbnail';
import { CatalogCard } from '@/ui/CatalogCard';
import { HeaderSpacer } from '@/ui/HeaderSpacer';
import { Icon } from '@/ui/Icon';
import { IconButton } from '@/ui/IconButton';
import { PickerGrid } from '@/ui/PickerGrid';
import { RainbowTitle } from '@/ui/RainbowTitle';
import { Screen } from '@/ui/Screen';

/**
 * Free Drawing's first screen (docs/UX.md "Free Drawing"): a "New drawing" card first (it carries on an unfinished
 * drawing), then every finished drawing, newest first, showing its colouring so far. Tapping one opens it to colour.
 */
export function DrawingsScreen() {
  useMenuMusic();
  const db = useSQLiteContext();
  const revision = useSyncExternalStore(subscribeContent, contentRevision);
  // eslint-disable-next-line react-hooks/exhaustive-deps -- `revision` re-reads the registry after a new drawing
  const drawings = useMemo(() => listPages(DRAWINGS_THEME.id), [revision]);
  const [progress, setProgress] = useState<Record<string, Artwork>>({});

  // Thumbnails show the child's colouring, so they recognise their own picture.
  useFocusEffect(
    useCallback(() => {
      let cancelled = false;
      Promise.all(
        drawings.map(async (p) => {
          const saved = await findInProgressColoring(db, p.id);
          return [p.id, { fills: saved?.fills ?? {}, strokes: saved?.strokes ?? [] }] as const;
        }),
      )
        .then((entries) => !cancelled && setProgress(Object.fromEntries(entries)))
        .catch((e: unknown) => console.warn('Could not load drawings', e));
      return () => {
        cancelled = true;
      };
    }, [db, drawings]),
  );

  return (
    <Screen>
      <View style={styles.header}>
        <IconButton icon="back" accessibilityLabel={S.say.back} onPress={() => router.dismissTo('/')} />
        <RainbowTitle subtitle={S.pick.draw} subtitleFontSize={34} />
        <HeaderSpacer />
      </View>
      <PickerGrid>
        <CatalogCard label={S.draw.newDrawing} hideLabel accent={DRAWINGS_THEME.color} onPress={() => router.push('/draw/new')} style={styles.card}>
          <View style={styles.newCard}>
            <Icon name="plus" size={96} color={DRAWINGS_THEME.color} strokeWidth={8} />
            <Icon name="crayonColor" size={88} color="#2A2733" accent="#FF6FB1" strokeWidth={3} />
          </View>
        </CatalogCard>
        {drawings.map((p, i) => (
          <CatalogCard
            key={p.id}
            label={S.draw.drawingSay(drawings.length - i)}
            hideLabel
            bleed
            accent={DRAWINGS_THEME.color}
            onPress={() => router.push({ pathname: '/color/[pageId]', params: { pageId: p.id } })}
            style={styles.card}
          >
            <PageThumbnail page={p} fills={progress[p.id]?.fills} strokes={progress[p.id]?.strokes} fit="cover" style={styles.thumb} />
          </CatalogCard>
        ))}
      </PickerGrid>
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between' },
  card: { width: '100%', height: '100%' },
  thumb: { flex: 1, alignSelf: 'stretch' },
  newCard: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 12 },
});
