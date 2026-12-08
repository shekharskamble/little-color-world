import { router, useFocusEffect } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { S, pageTitle } from '@/i18n';
import { listNumberItems } from '@/content/numbers';
import { getPage } from '@/content/registry';
import { displayFills, isNumberPictureDone, referenceFills } from '@/engine/colorByNumber/colorByNumber';
import type { FillMap } from '@/engine/coloring/history';
import { useNewItems } from '@/features/content-updates/newBadges';
import { numberSaveId } from '@/features/numbers/NumberScreen';
import { findInProgressColoring } from '@/persistence/artworkRepository';
import { PageThumbnail } from '@/render/PageThumbnail';
import { CatalogCard } from '@/ui/CatalogCard';
import { IconButton } from '@/ui/IconButton';
import { RainbowTitle } from '@/ui/RainbowTitle';
import { Screen } from '@/ui/Screen';
import { PickerGrid } from '@/ui/PickerGrid';
import { useMenuMusic } from '@/features/music/useMenuMusic';

const ACCENT = '#F2A93B';

/**
 * Color by Number: pick a picture. A picture the child has started shows their colours; an untouched one shows the
 * finished picture, so they can see what it will become. Finished ones carry a check.
 */
export default function NumberPictures() {
  useMenuMusic();
  const db = useSQLiteContext();
  const { items, isNew, opened } = useNewItems('numbers', listNumberItems());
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
        <IconButton icon="back" accessibilityLabel={S.say.back} onPress={() => router.dismissTo('/')} />
        <RainbowTitle subtitle={S.pick.numbers} subtitleFontSize={34} />
        <View style={styles.headerSpacer} />
      </View>
      <PickerGrid>
        {items.map((item) => {
          const page = getPage(item.pageId);
          const fills = progress[item.id] ?? {};
          const started = Object.keys(fills).length > 0;
          return (
            <CatalogCard
              key={item.id}
              label={page ? pageTitle(page) : item.id}
              hideLabel
              accent={ACCENT}
              isNew={isNew(item.id)}
              done={isNumberPictureDone(item, fills)}
              onPress={() => {
                opened(item.id);
                router.push({ pathname: '/numbers/[itemId]', params: { itemId: item.id } });
              }}
              style={styles.card}
            >
              {page ? (
                <PageThumbnail
                  page={page}
                  fills={started ? displayFills(item, fills, null) : referenceFills(item)}
                  fit="content"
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

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between' },
  headerSpacer: { width: 80 }, // mirrors the back button so the title stays centered
  card: { width: '100%', height: '100%' },
  thumb: { flex: 1, alignSelf: 'stretch' },
});
