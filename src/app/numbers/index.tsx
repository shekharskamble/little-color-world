import { router, useFocusEffect } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';

import { listNumberItems } from '@/content/numbers';
import { getPage } from '@/content/registry';
import { displayFills, isNumberPictureDone, referenceFills } from '@/engine/colorByNumber/colorByNumber';
import type { FillMap } from '@/engine/coloring/history';
import { numberSaveId } from '@/features/numbers/NumberScreen';
import { findInProgressColoring } from '@/persistence/artworkRepository';
import { PageThumbnail } from '@/render/PageThumbnail';
import { CatalogCard } from '@/ui/CatalogCard';
import { IconButton } from '@/ui/IconButton';
import { RainbowTitle } from '@/ui/RainbowTitle';
import { Screen } from '@/ui/Screen';

const ACCENT = '#F2A93B';

/**
 * Color by Number: pick a picture. A picture the child has started shows their colours; an untouched one shows the
 * finished picture, so they can see what it will become. Finished ones carry a check.
 */
export default function NumberPictures() {
  const db = useSQLiteContext();
  const items = listNumberItems();
  const [progress, setProgress] = useState<Record<string, FillMap>>({});

  useFocusEffect(
    useCallback(() => {
      let cancelled = false;
      Promise.all(items.map(async (item) => [item.id, (await findInProgressColoring(db, numberSaveId(item)))?.fills ?? {}] as const))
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
        <IconButton icon="back" accessibilityLabel="Back" onPress={() => router.dismissTo('/')} />
        <RainbowTitle subtitle="Pick a picture to color by number" subtitleFontSize={34} />
        <View style={styles.headerSpacer} />
      </View>
      <ScrollView style={styles.scroll} contentContainerStyle={styles.grid}>
        {items.map((item) => {
          const page = getPage(item.pageId);
          const fills = progress[item.id] ?? {};
          const started = Object.keys(fills).length > 0;
          return (
            <CatalogCard
              key={item.id}
              label={page?.title ?? item.id}
              hideLabel
              accent={ACCENT}
              done={isNumberPictureDone(item, fills)}
              onPress={() => router.push({ pathname: '/numbers/[itemId]', params: { itemId: item.id } })}
              style={styles.card}
            >
              {page ? (
                <PageThumbnail page={page} fills={started ? displayFills(item, fills, null) : referenceFills(item)} fit="content" style={styles.thumb} />
              ) : undefined}
            </CatalogCard>
          );
        })}
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between' },
  headerSpacer: { width: 80 }, // mirrors the back button so the title stays centered
  scroll: { flex: 1 },
  grid: { flexGrow: 1, flexDirection: 'row', flexWrap: 'wrap', gap: 32, alignContent: 'center', justifyContent: 'center', paddingTop: 16, paddingBottom: 32 },
  card: { width: '27%', aspectRatio: 4 / 3 },
  thumb: { flex: 1, alignSelf: 'stretch' },
});
