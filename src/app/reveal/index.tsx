import { router, useFocusEffect } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';

import { getPage } from '@/content/registry';
import { listRevealItems } from '@/content/reveal';
import { revealFills } from '@/engine/reveal/reveal';
import { RevealCover, type Rub } from '@/features/reveal/RevealCover';
import { loadReveals } from '@/persistence/activityRepository';
import { PageThumbnail } from '@/render/PageThumbnail';
import { CatalogCard } from '@/ui/CatalogCard';
import { IconButton } from '@/ui/IconButton';
import { RainbowTitle } from '@/ui/RainbowTitle';
import { Screen } from '@/ui/Screen';

const ACCENT = '#5FC4A8';
const NO_RUBS: readonly Rub[] = [];
/** The cover's blur on a card, page units: strong, because the card is small. */
const CARD_BLUR = 40;

/**
 * Magic Reveal: pick a picture. Each card shows the cover (white with a faint blurred shadow of the picture), so it
 * stays a surprise (owner 2026-11-28); a finished one shows its colours and carries a check.
 */
export default function RevealPictures() {
  const db = useSQLiteContext();
  const items = listRevealItems();
  const [finished, setFinished] = useState<ReadonlySet<string>>(new Set());

  useFocusEffect(
    useCallback(() => {
      let cancelled = false;
      loadReveals(db, new Map(items.map((i) => [i.id, i.version])))
        .then((saved) => !cancelled && setFinished(new Set([...saved].filter(([, s]) => s.completed).map(([id]) => id))))
        .catch((e: unknown) => console.warn('Could not load Magic Reveal progress', e));
      return () => {
        cancelled = true;
      };
    }, [db, items]),
  );

  return (
    <Screen>
      <View style={styles.header}>
        <IconButton icon="back" accessibilityLabel="Back" onPress={() => router.dismissTo('/')} />
        <RainbowTitle subtitle="Pick a picture to uncover" subtitleFontSize={34} />
        <View style={styles.headerSpacer} />
      </View>
      <ScrollView style={styles.scroll} contentContainerStyle={styles.grid}>
        {items.map((item) => {
          const page = getPage(item.pageId);
          return (
            <CatalogCard
              key={item.id}
              label={page?.title ?? item.id}
              hideLabel
              accent={ACCENT}
              done={finished.has(item.id)}
              onPress={() => router.push({ pathname: '/reveal/[itemId]', params: { itemId: item.id } })}
              style={styles.card}
            >
              {page && finished.has(item.id) ? (
                <PageThumbnail page={page} fills={revealFills(item)} fit="content" style={styles.thumb} />
              ) : page ? (
                <PageThumbnail page={page} fit="content" overlay={<RevealCover page={page} rubs={NO_RUBS} blur={CARD_BLUR} />} style={styles.thumb} />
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
