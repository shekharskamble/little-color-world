import { router, useFocusEffect } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { S, pageTitle } from '@/i18n';
import { getPuzzleItem, listPuzzleItems } from '@/content/puzzle';
import { useNewItems } from '@/features/content-updates/newBadges';
import { puzzlePicture } from '@/features/games/pictures';
import { PictureView } from '@/features/games/PictureViews';
import { loadPuzzles } from '@/persistence/activityRepository';
import { CatalogCard } from '@/ui/CatalogCard';
import { IconButton } from '@/ui/IconButton';
import { RainbowTitle } from '@/ui/RainbowTitle';
import { Screen } from '@/ui/Screen';
import { PickerGrid } from '@/ui/PickerGrid';
import { useMenuMusic } from '@/features/music/useMenuMusic';

const ACCENT = '#E0B640';
/** Bundled content: the same list for the app's lifetime. */
/** Picture Puzzle: pick one of its own pictures (content/puzzle.json). Finished ones carry a check. */
export default function PuzzlePictures() {
  useMenuMusic();
  const db = useSQLiteContext();
  const { items, isNew, opened } = useNewItems('puzzle', listPuzzleItems());
  // Only pictures whose page is here (puzzlePool's rule), downloaded ones first.
  const ids = useMemo(() => items.map((i) => i.id).filter((id) => puzzlePicture(id)), [items]);
  const [finished, setFinished] = useState<ReadonlySet<string>>(new Set());

  useFocusEffect(
    useCallback(() => {
      let cancelled = false;
      loadPuzzles(db, new Map(ids.map((id) => [id, getPuzzleItem(id)?.version ?? 0])))
        .then((saved) => !cancelled && setFinished(new Set([...saved].filter(([, s]) => s.completed).map(([id]) => id))))
        .catch((e: unknown) => console.warn('Could not load puzzle progress', e));
      return () => {
        cancelled = true;
      };
    }, [db, ids]),
  );

  return (
    <Screen>
      <View style={styles.header}>
        <IconButton icon="back" accessibilityLabel={S.say.back} onPress={() => router.dismissTo('/')} />
        <RainbowTitle subtitle={S.pick.puzzle} subtitleFontSize={34} />
        <View style={styles.headerSpacer} />
      </View>
      <PickerGrid>
        {ids.map((id) => {
          const picture = puzzlePicture(id);
          return (
            <CatalogCard
              key={id}
              label={picture ? pageTitle(picture.page) : id}
              hideLabel
              accent={ACCENT}
              isNew={isNew(id)}
              done={finished.has(id)}
              onPress={() => {
                opened(id);
                router.push({ pathname: '/puzzle/[itemId]', params: { itemId: id } });
              }}
              style={styles.card}
            >
              {picture ? <PictureView picture={picture} full style={styles.thumb} /> : undefined}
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
