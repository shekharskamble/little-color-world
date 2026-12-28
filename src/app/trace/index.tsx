import { router, useFocusEffect } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { S, traceTitle } from '@/i18n';
import { getPage } from '@/content/registry';
import { listTraces } from '@/content/traces';
import type { Artwork } from '@/engine/coloring/history';
import { restoreTrace } from '@/engine/tracing/trace';
import { pictureFills } from '@/features/coloring/pictureFills';
import { useNewItems } from '@/features/content-updates/newBadges';
import { traceGeometry, TraceInk } from '@/features/tracing/TraceInk';
import { findInProgressColoring } from '@/persistence/artworkRepository';
import { loadTraces, type SavedTrace } from '@/persistence/tracingRepository';
import { PageThumbnail } from '@/render/PageThumbnail';
import { CatalogCard } from '@/ui/CatalogCard';
import { IconButton } from '@/ui/IconButton';
import { RainbowTitle } from '@/ui/RainbowTitle';
import { Screen } from '@/ui/Screen';
import { PickerGrid } from '@/ui/PickerGrid';
import { useMenuMusic } from '@/features/music/useMenuMusic';
import { HeaderSpacer } from '@/ui/HeaderSpacer';

const ACCENT = '#4C8DF0';
/**
 * Trace: pick a picture to trace round (owner 2026-11-29: pictures instead of letters; the letter, number and shape
 * sets are kept under /trace/set but not linked). Each card shows the child's colouring and their tracing so far;
 * finished tracings carry a check.
 */
export default function TracePictures() {
  useMenuMusic();
  const db = useSQLiteContext();
  const { items, isNew, opened } = useNewItems('trace', listTraces('pictures'));
  const [traces, setTraces] = useState<ReadonlyMap<string, SavedTrace>>(new Map());
  const [progress, setProgress] = useState<Record<string, Artwork>>({});

  useFocusEffect(
    useCallback(() => {
      let cancelled = false;
      loadTraces(db)
        .then((saved) => !cancelled && setTraces(saved))
        .catch((e: unknown) => console.warn('Could not load tracings', e));
      Promise.all(
        items.map(async (item) => {
          const saved = await findInProgressColoring(db, item.colorPageId);
          return [item.colorPageId, { fills: saved?.fills ?? {}, strokes: saved?.strokes ?? [] }] as const;
        }),
      )
        .then((entries) => !cancelled && setProgress(Object.fromEntries(entries)))
        .catch((e: unknown) => console.warn('Could not load progress', e));
      return () => {
        cancelled = true;
      };
    }, [db, items]),
  );

  return (
    <Screen>
      <View style={styles.header}>
        <IconButton icon="back" accessibilityLabel={S.say.back} onPress={() => router.dismissTo('/')} />
        <RainbowTitle subtitle={S.pick.trace} subtitleFontSize={34} />
        <HeaderSpacer />
      </View>
      <PickerGrid>
        {items.map((item) => {
          const page = getPage(item.colorPageId);
          const saved = traces.get(item.id);
          const traced = saved && restoreTrace(traceGeometry(item).tracks, saved.state, saved.completed);
          return (
            <CatalogCard
              key={item.id}
              label={traceTitle(item)}
              hideLabel
              accent={ACCENT}
              done={saved?.completed ?? false}
              isNew={isNew(item.id)}
              onPress={() => {
                opened(item.id);
                router.push({ pathname: '/trace/[itemId]', params: { itemId: item.id } });
              }}
              style={styles.card}
            >
              {page ? (
                <PageThumbnail
                  page={page}
                  // The child's own colouring if they have started one; otherwise a finished tracing shows the picture in
                  // the colours its finish revealed.
                  fills={hasFills(progress[page.id]?.fills) ? progress[page.id]?.fills : saved?.completed ? pictureFills(page.id) : undefined}
                  strokes={progress[page.id]?.strokes}
                  fit="content"
                  overlay={traced ? <TraceInk item={item} state={traced} /> : undefined}
                  style={styles.thumb}
                />
              ) : undefined}
            </CatalogCard>
          );
        })}
      </PickerGrid>
    </Screen>
  );
}

const hasFills = (f: Artwork['fills'] | undefined) => f !== undefined && Object.keys(f).length > 0;

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between' },
  card: { width: '100%', height: '100%' },
  thumb: { flex: 1, alignSelf: 'stretch' },
});
