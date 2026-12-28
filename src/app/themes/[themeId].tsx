import { Redirect, router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useMemo, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { S, pageTitle, themeTitle } from '@/i18n';
import { getTheme, listPages, MY_PAGES_THEME, ownPagesEnabled } from '@/content/registry';
import type { Artwork } from '@/engine/coloring/history';
import { newFirst, useContentRevision, useNewBadges } from '@/features/content-updates/newBadges';
import { findInProgressColoring } from '@/persistence/artworkRepository';
import { markPageSeen, markThemeSeen } from '@/persistence/contentRepository';
import { PageThumbnail } from '@/render/PageThumbnail';
import { CatalogCard } from '@/ui/CatalogCard';
import { IconButton } from '@/ui/IconButton';
import { RainbowTitle } from '@/ui/RainbowTitle';
import { Screen } from '@/ui/Screen';
import { colors, roundedFont, tones } from '@/ui/tokens';
import { PickerGrid } from '@/ui/PickerGrid';
import { useMenuMusic } from '@/features/music/useMenuMusic';
import { HeaderSpacer } from '@/ui/HeaderSpacer';
import { ParentalGate } from '@/ui/ParentalGate';
import { ToyButton } from '@/ui/ToyButton';
import { Icon } from '@/ui/Icon';

export default function PageSelection() {
  useMenuMusic();
  const { themeId } = useLocalSearchParams<{ themeId: string }>();
  const db = useSQLiteContext();
  const revision = useContentRevision();
  const badges = useNewBadges();
  const theme = getTheme(themeId);
  // Pictures that downloaded recently come first; the NEW badge stays until each one is opened.
  // eslint-disable-next-line react-hooks/exhaustive-deps -- `revision` re-reads the registry after a download
  const pages = useMemo(() => newFirst(listPages(themeId), (p) => p.id, badges.recent), [themeId, badges, revision]);
  const accent = theme?.color ?? colors.accent;
  const [progress, setProgress] = useState<Record<string, Artwork>>({});
  // My Pages (docs/UX.md "My Pages"): a grown-ups' button, behind the parental gate, adds, prints and deletes pages.
  const mine = themeId === MY_PAGES_THEME.id;
  const [gate, setGate] = useState(false);
  const openGrownUps = () => setGate(true);

  // Opening the theme clears its NEW badge in the picker.
  useFocusEffect(
    useCallback(() => {
      markThemeSeen(db, themeId).catch((e: unknown) => console.warn('Could not clear NEW badge', e));
    }, [db, themeId]),
  );

  // Thumbnails show the child's unfinished work so they recognise "their" picture.
  useFocusEffect(
    useCallback(() => {
      let cancelled = false;
      Promise.all(
        pages.map(async (p) => {
          const saved = await findInProgressColoring(db, p.id);
          return [p.id, { fills: saved?.fills ?? {}, strokes: saved?.strokes ?? [] }] as const;
        }),
      )
        .then((entries) => !cancelled && setProgress(Object.fromEntries(entries)))
        .catch((e: unknown) => console.warn('Could not load progress', e));
      return () => {
        cancelled = true;
      };
    }, [db, pages]),
  );

  // My Pages is off unless a grown-up turned it on in Settings: a stale link goes back to the catalog.
  if (mine && !ownPagesEnabled()) return <Redirect href="/themes" />;

  return (
    <Screen
      overlay={
        gate && (
          <ParentalGate
            prompt={S.myPages.toOpen}
            onCancel={() => setGate(false)}
            onPass={() => {
              setGate(false);
              router.push('/my-pages');
            }}
          />
        )
      }
    >
      <View style={styles.header}>
        <IconButton icon="back" accessibilityLabel={S.say.back} onPress={() => router.dismissTo('/themes')} />
        <RainbowTitle title={theme ? themeTitle(theme) : ''} />
        {mine ? <IconButton icon="settings" tone="teal" accessibilityLabel={S.myPages.addSay} onPress={openGrownUps} /> : <HeaderSpacer />}
      </View>
      {mine && pages.length === 0 ? (
        // Nothing made yet: a word for the child, and the grown-ups' way in (still behind the gate).
        <View style={styles.empty}>
          <Text style={styles.emptyGlyph} accessible={false}>
            {MY_PAGES_THEME.emoji}
          </Text>
          <Text style={styles.emptyText}>{S.myPages.empty}</Text>
          <ToyButton accessibilityLabel={S.myPages.addSay} onPress={openGrownUps} tone="teal" style={styles.addButton} contentStyle={styles.addFace}>
            <Icon name="camera" size={30} color={tones.teal.icon} strokeWidth={4.5} />
            <Text style={styles.addText}>{S.myPages.addDrawing}</Text>
          </ToyButton>
        </View>
      ) : pages.length === 0 ? (
        // Stub: no bundled pages for this theme yet (artwork pipeline, Phase 3). Shown openly, never as a broken screen.
        <View style={styles.empty}>
          <CatalogCard label={S.say.noPictures} hideLabel accent={accent} onPress={() => router.dismissTo('/themes')} style={styles.card} />
          <Text style={styles.emptyText}>New pictures are coming soon</Text>
        </View>
      ) : (
        // Scrolls once a theme has more than two rows (Shapes has 30 pages).
        <PickerGrid>
          {pages.map((p) => (
            <CatalogCard
              key={p.id}
              label={pageTitle(p)}
              hideLabel
              bleed
              accent={accent}
              isNew={badges.pages.has(p.id)}
              onPress={() => {
                markPageSeen(db, p.id).catch((e: unknown) => console.warn('Could not clear NEW badge', e));
                router.push({ pathname: '/color/[pageId]', params: { pageId: p.id } });
              }}
              style={styles.card}
            >
              <PageThumbnail page={p} fills={progress[p.id]?.fills} strokes={progress[p.id]?.strokes} fit="cover" style={styles.thumb} />
            </CatalogCard>
          ))}
        </PickerGrid>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between' },
  card: { width: '100%', height: '100%' },
  thumb: { flex: 1, alignSelf: 'stretch' },
  empty: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 20, paddingBottom: 48 },
  emptyText: { fontFamily: roundedFont, fontSize: 24, fontWeight: '800', color: colors.inkSoft, textAlign: 'center', maxWidth: 640 },
  emptyGlyph: { fontSize: 96 },
  addButton: { height: 72 },
  addFace: { flexDirection: 'row', gap: 12, paddingHorizontal: 28 },
  addText: { fontFamily: roundedFont, fontSize: 22, fontWeight: '800', color: tones.teal.icon },
});
