import { router, useFocusEffect } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { S, pageTitle } from '@/i18n';
import { listDotsItems } from '@/content/dots';
import { getNumberItem } from '@/content/numbers';
import { getPage } from '@/content/registry';
import { referenceFills } from '@/engine/colorByNumber/colorByNumber';
import { useNewItems } from '@/features/content-updates/newBadges';
import { DotsThumbnail } from '@/features/dots/DotsThumbnail';
import { loadAllDots, type DotsProgress, type Saved } from '@/persistence/activityRepository';
import { PageThumbnail } from '@/render/PageThumbnail';
import { CatalogCard } from '@/ui/CatalogCard';
import { IconButton } from '@/ui/IconButton';
import { RainbowTitle } from '@/ui/RainbowTitle';
import { Screen } from '@/ui/Screen';
import { PickerGrid } from '@/ui/PickerGrid';
import { useMenuMusic } from '@/features/music/useMenuMusic';

const ACCENT = '#F28C6B';

/**
 * Dot to Dot: pick a picture. Each card shows its dots and numbers over a faint ghost of the picture; a finished one
 * shows the final picture in colour with a check (owner 2026-11-28; only finished pictures are saved).
 */
export default function DotsPictures() {
  useMenuMusic();
  const db = useSQLiteContext();
  const { items, isNew, opened } = useNewItems('dots', listDotsItems());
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
        <IconButton icon="back" accessibilityLabel={S.say.back} onPress={() => router.dismissTo('/')} />
        <RainbowTitle subtitle={S.pick.dots} subtitleFontSize={34} />
        <View style={styles.headerSpacer} />
      </View>
      <PickerGrid>
        {items.map((item) => {
          const page = getPage(item.pageId);
          const finished = progress.get(item.id)?.completed ?? false;
          const colours = getNumberItem(item.numberItemId);
          return (
            <CatalogCard
              key={item.id}
              label={page ? pageTitle(page) : item.id}
              hideLabel
              accent={ACCENT}
              isNew={isNew(item.id)}
              done={finished}
              onPress={() => {
                opened(item.id);
                router.push({ pathname: '/dots/[dotsId]', params: { dotsId: item.id } });
              }}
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
      </PickerGrid>
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between' },
  headerSpacer: { width: 80 }, // mirrors the back button so the title stays centered
  card: { width: '100%', height: '100%' },
  thumb: { flex: 1, alignSelf: 'stretch' },
});
