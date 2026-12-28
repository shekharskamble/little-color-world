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
  const [cardH, setCardH] = useState(0);
  /** The plus button: about 60% of the card's height, never bigger than on the 13" iPad. */
  const plusD = Math.round(Math.min(116, cardH * 0.6));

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
          {/* A big round toy button with a plus: "tap here to start a drawing" (owner 2026-12-28). Sized from the card, so
              it fits a phone's small cards as well as the iPad's (owner report 2026-12-28: cut off on iPhone). */}
          <View style={styles.newCard} onLayout={(e) => setCardH(e.nativeEvent.layout.height)}>
            {cardH > 0 && (
              <View style={[styles.plusButton, { width: plusD, height: plusD, borderRadius: plusD / 2, borderBottomWidth: Math.max(4, plusD * 0.07) }]}>
                <Icon name="plus" size={plusD * 0.6} color="#FFFFFF" strokeWidth={plusD > 80 ? 9 : 7} />
              </View>
            )}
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
  newCard: { flex: 1, alignSelf: 'stretch', alignItems: 'center', justifyContent: 'center' },
  // Size, roundness and lip are set from the card's height.
  plusButton: { alignItems: 'center', justifyContent: 'center', backgroundColor: DRAWINGS_THEME.color, borderBottomColor: '#B97A2C' },
});
