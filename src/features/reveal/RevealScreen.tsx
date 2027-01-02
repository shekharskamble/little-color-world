import { router } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useReducedMotion, useSharedValue, withTiming } from 'react-native-reanimated';

import { S, pageTitle } from '@/i18n';
import type { ColoringPage } from '@/content/schema/page';
import type { RevealItem } from '@/content/schema/reveal';
import { prepareRegions } from '@/engine/coloring/hitTest';
import type { Point } from '@/engine/geometry/path';
import { replay, REVEAL_DONE, revealCells, revealed, revealFills, rub } from '@/engine/reveal/reveal';
import { useActivitySaver } from '@/features/activityProgress';
import { CelebrationLayer, type Celebration } from '@/features/coloring/Celebration';
import { popStars } from '@/features/coloring/celebrationStars';
import { ConfettiLayer } from '@/features/coloring/Confetti';
import { PictureMotionView, themeMotion } from '@/features/coloring/PictureMotion';
import { loadReveal, saveReveal } from '@/persistence/activityRepository';
import { noteFinished } from '@/features/settings/grownUps';
import { finishFeedback } from '@/ui/feedback';
import { IconButton } from '@/ui/IconButton';
import { RainbowTitle } from '@/ui/RainbowTitle';
import { Screen } from '@/ui/Screen';
import { colors, radius, size } from '@/ui/tokens';

import { RevealCanvas } from './RevealCanvas';
import type { Rub } from './RevealCover';
import { useActivityMusic } from '@/features/music/useMenuMusic';
import { RAIL_BUTTON, useCompact } from '@/ui/compact';
import { SideRail } from '@/ui/SideRail';

const POP_MS = 1000;
const FADE_MS = 900;
/** A rub keeps a point only this far (page units) from its last: smooth enough to draw, small enough to save. */
const MIN_STEP = 6;

// Most iPads have no haptic engine; the calls are harmless there.
const haptic = {
  // The ta-da and success haptic, the same in every mode (src/ui/feedback.ts).
  success: finishFeedback,
};

let nextKey = 1;

/**
 * Magic Reveal (docs/UX.md): a blank colouring page; rubbing paints the picture's colours in. Once most of the drawing
 * shows, the rest of the cover fades away, confetti plays and a big check goes back to the pictures. The rubs are saved
 * as the child goes and replayed on reopening; a finished picture reopens finished, and keeps its check in the list
 * even if they start it again.
 */
export function RevealScreen({ item, page }: { item: RevealItem; page: ColoringPage }) {
  useActivityMusic();
  // A phone in landscape (docs/IPHONE.md): the buttons in a column on the left, no title bar.
  const compact = useCompact();
  const db = useSQLiteContext();
  const fills = useMemo(() => revealFills(item), [item]);
  const [, , pw, ph] = page.viewBox;
  const cells = useMemo(() => revealCells(prepareRegions(page), pw, ph), [page, pw, ph]);
  const [uncovered, setUncovered] = useState<readonly boolean[]>(() => cells.map(() => false));
  const [rubs, setRubs] = useState<readonly Rub[]>([]);
  const [done, setDone] = useState(false);
  // Touches wait for the restore, so it can never overwrite fresh rubbing.
  const [ready, setReady] = useState(false);
  const cover = useSharedValue(1);
  const still = useReducedMotion();
  const [pops, setPops] = useState<Celebration[]>([]);
  const [confetti, setConfetti] = useState<number | null>(null);
  const donePop = useCallback((key: number) => setPops((p) => p.filter((c) => c.key !== key)), []);
  const doneConfetti = useCallback(() => setConfetti(null), []);

  useEffect(() => {
    let cancelled = false;
    loadReveal(db, item.id, item.version)
      .then((saved) => {
        if (cancelled || !saved) return;
        if (saved.completed && !saved.state?.rubs.length) {
          // Finished, and not started again since: it reopens finished.
          setDone(true);
          cover.set(0);
        } else if (saved.state) {
          setRubs(saved.state.rubs);
          const restored = replay(cells, saved.state.rubs);
          setUncovered(restored);
          if (revealed(restored, cells.length) >= REVEAL_DONE) {
            setDone(true);
            cover.set(0);
          }
        }
      })
      .catch((e: unknown) => console.warn('Could not restore Magic Reveal', e))
      .finally(() => !cancelled && setReady(true));
    return () => {
      cancelled = true;
    };
  }, [db, item.id, item.version, cells, cover]);

  const save = useCallback(
    (s: { rubs: readonly Rub[]; done: boolean }) => saveReveal(db, item.id, item.version, { rubs: s.done ? [] : s.rubs.map((r) => [...r]) }, s.done),
    [db, item.id, item.version],
  );
  const saver = useActivitySaver(save, 'Magic Reveal');

  const onMove = (from: Point | null, to: Point, at: Point) => {
    if (done || !ready) return;
    // A touch-down starts a new rub; each move adds to the newest, skipping points too close to the last.
    const last = rubs[rubs.length - 1];
    const tooClose = from && last && Math.hypot(to.x - last[last.length - 2]!, to.y - last[last.length - 1]!) < MIN_STEP;
    const nextRubs = !from ? [...rubs, [to.x, to.y]] : tooClose ? rubs : [...rubs.slice(0, -1), [...(last ?? []), to.x, to.y]];
    if (nextRubs !== rubs) {
      setRubs(nextRubs);
      saver.schedule({ rubs: nextRubs, done: false });
    }
    const next = rub(cells, uncovered, from ?? to, to);
    if (next === uncovered) return;
    setUncovered(next);
    if (revealed(next, cells.length) < REVEAL_DONE) return;
    setDone(true);
    // Saved straight away as finished, so the list's check is there even if they leave at once.
    saver.schedule({ rubs: [], done: true });
    void saver.flush();
    cover.set(withTiming(0, { duration: still ? 0 : FADE_MS }));
    setPops((p) => [...p, { key: nextKey++, stars: popStars(at.x, at.y, still), duration: POP_MS }]);
    if (!still) setConfetti(nextKey++);
    haptic.success();
    noteFinished();
  };

  const again = () => {
    setRubs([]);
    setUncovered(cells.map(() => false));
    setDone(false);
    cover.set(1);
    // Starting again keeps the check (saved as not finished, which never clears it), with no rubs.
    saver.schedule({ rubs: [], done: false });
  };

  return (
    <Screen scenery="sky" bottomPadding={8} overlay={<ConfettiLayer playKey={confetti} onDone={doneConfetti} />}>
      <View style={compact ? styles.compactBody : styles.column}>
      {compact ? (
        <SideRail>
          <IconButton icon="back" tone="blue" accessibilityLabel={S.say.back} compactDiameter={RAIL_BUTTON} onPress={() => router.dismissTo('/reveal')} />
          <IconButton icon="reset" tone="teal" compactDiameter={RAIL_BUTTON} accessibilityLabel={S.say.startAgain} disabled={rubs.length === 0 && !done} onPress={again} />
        </SideRail>
      ) : (
      <View style={styles.topBar}>
        <IconButton icon="back" tone="blue" accessibilityLabel={S.say.back} diameter={size.touchPrimary} onPress={() => router.dismissTo('/reveal')} />
        <RainbowTitle title={pageTitle(page)} subtitle={S.play.reveal} />
        <IconButton icon="reset" tone="teal" diameter={size.touchPrimary} accessibilityLabel={S.say.startAgain} disabled={rubs.length === 0 && !done} onPress={again} />
      </View>
      )}
      <View style={[styles.card, compact && styles.cardCompact]}>
        <PictureMotionView replayable motion={themeMotion(page.themeId)} playKey={confetti} style={styles.moving}>
          <RevealCanvas page={page} fills={fills} rubs={rubs} coverOpacity={cover} onMove={onMove} />
        </PictureMotionView>
        <CelebrationLayer items={pops} onDone={donePop} />
        {done && (
          <View style={styles.finish}>
            <IconButton icon="check" tone="green" accessibilityLabel={S.say.allDone} diameter={120} compactDiameter={RAIL_BUTTON} onPress={() => router.dismissTo('/reveal')} />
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
  finish: { position: 'absolute', right: 32, bottom: 32 },
});
