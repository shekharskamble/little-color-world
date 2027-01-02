import * as Haptics from 'expo-haptics';
import { router } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useReducedMotion, useSharedValue, withTiming } from 'react-native-reanimated';

import { S, pageTitle } from '@/i18n';
import type { DotsItem } from '@/content/schema/dots';
import type { NumberItem } from '@/content/schema/number';
import type { ColoringPage } from '@/content/schema/page';
import { referenceFills } from '@/engine/colorByNumber/colorByNumber';
import { connectMove, isDotsDone } from '@/engine/dots/dots';
import type { Point } from '@/engine/geometry/path';
import { useActivitySaver } from '@/features/activityProgress';
import { CelebrationLayer, type Celebration } from '@/features/coloring/Celebration';
import { popStars } from '@/features/coloring/celebrationStars';
import { ConfettiLayer } from '@/features/coloring/Confetti';
import { PictureMotionView, themeMotion } from '@/features/coloring/PictureMotion';
import { loadDots, saveDots } from '@/persistence/activityRepository';
import { Icon } from '@/ui/Icon';
import { noteFinished } from '@/features/settings/grownUps';
import { finishFeedback } from '@/ui/feedback';
import { IconButton } from '@/ui/IconButton';
import { RainbowTitle } from '@/ui/RainbowTitle';
import { Screen } from '@/ui/Screen';
import { ToyButton } from '@/ui/ToyButton';
import { colors, radius, roundedFont, size, tones } from '@/ui/tokens';

import { DotsCanvas } from './DotsCanvas';
import { useActivityMusic } from '@/features/music/useMenuMusic';
import { RAIL_BUTTON, useCompact } from '@/ui/compact';
import { SideRail } from '@/ui/SideRail';

const POP_MS = 1000;
const FADE_MS = 1200;

// Most iPads have no haptic engine; the calls are harmless there.
const haptic = {
  light: () => void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {}),
  // The ta-da and success haptic, the same in every mode (src/ui/feedback.ts).
  success: finishFeedback,
};

let nextKey = 1;

/**
 * Dot to Dot (docs/UX.md): drag (or tap) from dot to dot in number order. Each joined dot pops stars; joining the last
 * closes the shape, the picture fades in in colour with confetti (the same as every finish; owner 2026-12-07, was a star shower), and "Color it!" opens its coloring page.
 * Only a finished picture is saved (owner 2026-11-28): it reopens as the coloured picture with a check, and keeps its
 * check in the list even if they start it again. An unfinished one starts fresh next time.
 */
export function DotsScreen({
  item,
  colours,
  page,
  demoJoined = null,
}: {
  item: DotsItem;
  colours: NumberItem;
  page: ColoringPage;
  /** Screenshots only (src/features/games/demo.ts): start with this many dots joined. */
  demoJoined?: number | null;
}) {
  useActivityMusic();
  // A phone in landscape (docs/IPHONE.md): the buttons in a column on the left, no title bar.
  const compact = useCompact();
  const db = useSQLiteContext();
  const dots = useMemo(() => item.dots.map(([x, y]) => ({ x, y })), [item]);
  // The picture on plain paper: its background colour would stop short of the canvas's margin, like a box.
  const fills = useMemo(() => {
    const { background: _, ...parts } = referenceFills(colours);
    return parts;
  }, [colours]);
  const [joined, setJoined] = useState(() => Math.min(demoJoined ?? 1, item.dots.length - 1));
  // Touches wait for the restore, so it can never overwrite fresh joining.
  const [ready, setReady] = useState(false);
  const done = isDotsDone(dots, joined);
  const shown = useSharedValue(0);
  const still = useReducedMotion();
  const [pops, setPops] = useState<Celebration[]>([]);
  const [confetti, setConfetti] = useState<number | null>(null);
  const donePop = useCallback((key: number) => setPops((p) => p.filter((c) => c.key !== key)), []);
  const doneConfetti = useCallback(() => setConfetti(null), []);

  useEffect(() => {
    let cancelled = false;
    loadDots(db, item.id, item.version)
      .then((saved) => {
        if (cancelled || !saved) return;
        if (!saved.completed) return;
        setJoined(dots.length);
        shown.set(1);
      })
      .catch((e: unknown) => console.warn('Could not restore Dot to Dot', e))
      .finally(() => !cancelled && setReady(true));
    return () => {
      cancelled = true;
    };
  }, [db, item.id, item.version, dots, shown]);

  const save = useCallback((n: number) => saveDots(db, item.id, item.version, { joined: n }, true), [db, item.id, item.version]);
  const saver = useActivitySaver(save, 'Dot to Dot');

  const onMove = (from: Point | null, to: Point, at: Point) => {
    if (done || !ready) return;
    const next = connectMove(dots, joined, from, to);
    if (next === joined) return;
    setJoined(next);
    setPops((p) => [...p, { key: nextKey++, stars: popStars(at.x, at.y, still), duration: POP_MS }]);
    if (!isDotsDone(dots, next)) {
      haptic.light();
      return;
    }
    // Only a finished picture is saved, straight away, so the list's check is there even if they leave at once.
    saver.schedule(next);
    void saver.flush();
    shown.set(withTiming(1, { duration: still ? 0 : FADE_MS }));
    // Confetti is all motion, so with reduced motion the finish is the fade, the ta-da and the haptic.
    if (!still) setConfetti(nextKey++);
    haptic.success();
    noteFinished();
  };

  const again = () => {
    setJoined(1);
    shown.set(0);
  };

  return (
    <Screen scenery="sky" bottomPadding={8} overlay={<ConfettiLayer playKey={confetti} onDone={doneConfetti} />}>
      <View style={compact ? styles.compactBody : styles.column}>
      {compact ? (
        <SideRail>
          <IconButton icon="back" tone="blue" accessibilityLabel={S.say.back} compactDiameter={RAIL_BUTTON} onPress={() => router.dismissTo('/dots')} />
          {done && (
            <IconButton
              icon="palette"
              tone="green"
              compactDiameter={RAIL_BUTTON}
              accessibilityLabel={S.say.nowColorIt}
              onPress={() => router.push({ pathname: '/color/[pageId]', params: { pageId: page.id } })}
            />
          )}
          <IconButton icon="reset" tone="teal" compactDiameter={RAIL_BUTTON} accessibilityLabel={S.say.startAgain} disabled={joined === 1} onPress={again} />
        </SideRail>
      ) : (
      <View style={styles.topBar}>
        <IconButton icon="back" tone="blue" accessibilityLabel={S.say.back} diameter={size.touchPrimary} onPress={() => router.dismissTo('/dots')} />
        <View style={styles.title} pointerEvents="none">
          <RainbowTitle title={done ? pageTitle(page) : S.home.dots} subtitle={done ? undefined : S.play.dots} />
        </View>
        <View style={styles.actions}>
          {done && (
            <ToyButton
              tone="green"
              accessibilityLabel={S.say.nowColorIt}
              lip={8}
              onPress={() => router.push({ pathname: '/color/[pageId]', params: { pageId: page.id } })}
              style={styles.colorIt}
              contentStyle={styles.colorItFace}
            >
              <Icon name="palette" size={36} color={tones.green.icon} strokeWidth={4.5} />
              <Text style={styles.colorItText}>{S.play.colorIt}</Text>
            </ToyButton>
          )}
          <IconButton
            icon="reset"
            tone="teal"
            diameter={size.touchPrimary}
            accessibilityLabel={S.say.startAgain}
            disabled={joined === 1}
            onPress={again}
          />
        </View>
      </View>
      )}
      <View style={[styles.card, compact && styles.cardCompact]}>
        <PictureMotionView replayable motion={themeMotion(page.themeId)} playKey={confetti} style={styles.moving}>
          <DotsCanvas page={page} dots={dots} joined={joined} fills={fills} shown={shown} onMove={onMove} />
        </PictureMotionView>
        <CelebrationLayer items={pops} onDone={donePop} />
        {done && (
          <View style={styles.finish}>
            <IconButton icon="check" tone="green" accessibilityLabel={S.say.allDone} diameter={96} compactDiameter={RAIL_BUTTON} onPress={() => router.dismissTo('/dots')} />
          </View>
        )}
      </View>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  moving: { flex: 1 },
  column: { flex: 1 },
  // Phone (compact) layout, docs/IPHONE.md.
  compactBody: { flex: 1, flexDirection: 'row', gap: 8 },
  cardCompact: { borderRadius: 22, borderWidth: 4 },
  topBar: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 },
  card: { flex: 1, backgroundColor: colors.bgCard, borderRadius: radius.card, overflow: 'hidden', borderWidth: 6, borderColor: colors.sand },
  title: { position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, alignItems: 'center', justifyContent: 'center' },
  actions: { flexDirection: 'row', alignItems: 'center', gap: 16 },
  // Inside the canvas, bottom right (owner 2026-11-29); "Color it!" is up in the top bar.
  finish: { position: 'absolute', right: 24, bottom: 24 },
  colorIt: { height: size.touchPrimary },
  colorItFace: { flexDirection: 'row', gap: 10, paddingHorizontal: 26 },
  colorItText: { fontFamily: roundedFont, fontSize: 28, fontWeight: '900', color: colors.bgCard },
});
