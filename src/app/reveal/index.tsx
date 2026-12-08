import { router, useFocusEffect } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { S, pageTitle } from '@/i18n';
import { getPage } from '@/content/registry';
import { listRevealItems } from '@/content/reveal';
import { revealFills } from '@/engine/reveal/reveal';
import { useNewItems } from '@/features/content-updates/newBadges';
import { RevealCover, type Rub } from '@/features/reveal/RevealCover';
import { loadReveals } from '@/persistence/activityRepository';
import { PageThumbnail } from '@/render/PageThumbnail';
import { CatalogCard } from '@/ui/CatalogCard';
import { IconButton } from '@/ui/IconButton';
import { RainbowTitle } from '@/ui/RainbowTitle';
import { Screen } from '@/ui/Screen';
import { PickerGrid } from '@/ui/PickerGrid';
import { useMenuMusic } from '@/features/music/useMenuMusic';

const ACCENT = '#5FC4A8';
const NO_RUBS: readonly Rub[] = [];
/** The cover's blur on a card, page units: strong, because the card is small. */
const CARD_BLUR = 40;

/**
 * Magic Reveal: pick a picture. Each card shows the cover (white with a faint blurred shadow of the picture), so it
 * stays a surprise (owner 2026-11-28); a finished one shows its colours and carries a check.
 */
export default function RevealPictures() {
  useMenuMusic();
  const db = useSQLiteContext();
  const { items, isNew, opened } = useNewItems('reveal', listRevealItems());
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
        <IconButton icon="back" accessibilityLabel={S.say.back} onPress={() => router.dismissTo('/')} />
        <RainbowTitle subtitle={S.pick.reveal} subtitleFontSize={34} />
        <View style={styles.headerSpacer} />
      </View>
      <PickerGrid>
        {items.map((item) => {
          const page = getPage(item.pageId);
          return (
            <CatalogCard
              key={item.id}
              label={page ? pageTitle(page) : item.id}
              hideLabel
              accent={ACCENT}
              isNew={isNew(item.id)}
              done={finished.has(item.id)}
              onPress={() => {
                opened(item.id);
                router.push({ pathname: '/reveal/[itemId]', params: { itemId: item.id } });
              }}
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
