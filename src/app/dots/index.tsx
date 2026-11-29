import { router, useFocusEffect } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';

import { listDotsItems } from '@/content/dots';
import { getNumberItem } from '@/content/numbers';
import { getPage } from '@/content/registry';
import { referenceFills } from '@/engine/colorByNumber/colorByNumber';
import { DotsThumbnail } from '@/features/dots/DotsThumbnail';
import { loadAllDots, type DotsProgress, type Saved } from '@/persistence/activityRepository';
import { PageThumbnail } from '@/render/PageThumbnail';
import { CatalogCard } from '@/ui/CatalogCard';
import { IconButton } from '@/ui/IconButton';
import { RainbowTitle } from '@/ui/RainbowTitle';
import { Screen } from '@/ui/Screen';

const ACCENT = '#F28C6B';

/**
 * Dot to Dot: pick a picture. Each card shows its dots and numbers over a faint ghost of the picture; a finished one
 * shows the final picture in colour with a check (owner 2026-11-28; only finished pictures are saved).
 */
export default function DotsPictures() {
  const db = useSQLiteContext();
  const items = listDotsItems();
  const [progress, setProgress] = useState<ReadonlyMap<string, Saved<DotsProgress>>>(new Map());

  useFocusEffect(
    useCallback(() => {
      let cancelled = false;
      loadAllDots(db, new Map(items.map((i) => [i.id, i.version])))
        .then((saved) => !cancelled && setProgress(saved))
        .catch((e: unknown) => console.warn('Could not load Dot to Dot progress', e));
      return () => {
        cancelled = true;
      };
    }, [db, items]),
  );

  return (
    <Screen>
      <View style={styles.header}>
        <IconButton icon="back" accessibilityLabel="Back" onPress={() => router.dismissTo('/')} />
        <RainbowTitle subtitle="Pick some dots to join" subtitleFontSize={34} />
        <View style={styles.headerSpacer} />
      </View>
      <ScrollView style={styles.scroll} contentContainerStyle={styles.grid}>
        {items.map((item) => {
          const page = getPage(item.pageId);
          const finished = progress.get(item.id)?.completed ?? false;
          const colours = getNumberItem(item.numberItemId);
          return (
            <CatalogCard
              key={item.id}
              label={page?.title ?? item.id}
              hideLabel
              accent={ACCENT}
              done={finished}
              onPress={() => router.push({ pathname: '/dots/[dotsId]', params: { dotsId: item.id } })}
              style={styles.card}
            >
              {page && finished && colours ? (
                <PageThumbnail page={page} fills={referenceFills(colours)} fit="content" style={styles.thumb} />
              ) : page ? (
                <DotsThumbnail dots={item.dots.map(([x, y]) => ({ x, y }))} page={page} style={styles.thumb} />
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
  grid: {
    flexGrow: 1,
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 32,
    alignContent: 'center',
    justifyContent: 'center',
    paddingTop: 16,
    paddingBottom: 32,
  },
  card: { width: '27%', aspectRatio: 4 / 3 },
  thumb: { flex: 1, alignSelf: 'stretch' },
});
