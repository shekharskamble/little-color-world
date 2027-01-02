import * as Haptics from 'expo-haptics';
import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AppState, StyleSheet, Text, View } from 'react-native';
import { useReducedMotion } from 'react-native-reanimated';

import { S, traceTitle } from '@/i18n';
import type { ColoringPage } from '@/content/schema/page';
import type { TraceItem } from '@/content/schema/trace';
import { createAutosaver } from '@/engine/autosave';
import type { Point } from '@/engine/geometry/path';
import { isTraceDone, restoreTrace, START, traceMove, type TraceState } from '@/engine/tracing/trace';
import type { Celebration } from '@/features/coloring/Celebration';
import { pictureFills } from '@/features/coloring/pictureFills';
import { popStars } from '@/features/coloring/celebrationStars';
import { ConfettiLayer } from '@/features/coloring/Confetti';
import { PictureMotionView, themeMotion } from '@/features/coloring/PictureMotion';
import { loadTrace, saveTrace } from '@/persistence/tracingRepository';
import { Icon } from '@/ui/Icon';
import { noteFinished } from '@/features/settings/grownUps';
import { finishFeedback } from '@/ui/feedback';
import { IconButton } from '@/ui/IconButton';
import { RainbowTitle } from '@/ui/RainbowTitle';
import { Screen } from '@/ui/Screen';
import { ToyButton } from '@/ui/ToyButton';
import { colors, radius, roundedFont, size, tones } from '@/ui/tokens';

import { StrokeStars } from './StrokeStars';
import { TraceCanvas } from './TraceCanvas';
import { inkColor, traceGeometry } from './TraceInk';
import { useActivityMusic } from '@/features/music/useMenuMusic';
import { RAIL_BUTTON, useCompact } from '@/ui/compact';
import { SideRail } from '@/ui/SideRail';

const POP_MS = 1000;
/** The colour reveal at the finish: about this long in all, each part at least REVEAL_MIN_STEP_MS after the last. */
const REVEAL_MS = 1300;
const REVEAL_MIN_STEP_MS = 45;
const REVEAL_MAX_STEP_MS = 130;
/** Tracing changes many times a second; it is saved this long after the finger stops, and on leaving. */
const AUTOSAVE_DELAY_MS = 600;

// Most iPads have no haptic engine; the calls are harmless there.
const haptic = {
  light: () => void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {}),
  // The ta-da and success haptic, the same in every mode (src/ui/feedback.ts).
  success: finishFeedback,
};

let nextKey = 1;

/**
 * Trace each stroke in order; when the last one is done, the picture colours itself in, part by part, with confetti;
 * "Color it!" then opens the blank page to colour it again by hand.
 * Progress is saved as the child traces and restored on reopening (a finished item reopens finished).
 */
export function TraceScreen({ item, page }: { item: TraceItem; page: ColoringPage }) {
  useActivityMusic();
  // A phone in landscape (docs/IPHONE.md): the buttons in a column on the left, no title bar.
  const compact = useCompact();
  const db = useSQLiteContext();
  const { tracks } = traceGeometry(item);
  const [state, setState] = useState(START);
  // The latest state, ahead of the render: touches that queue up while the JS thread is busy are each measured from
  // the one before (owner 2026-12-28, iPad log: after a 0.7 s freeze every queued touch was measured from the last
  // render's state, only the first counted, and the ink was left behind the finger).
  const latest = useRef(START);
  // The screen redraws at most once a frame (touches come up to 120 times a second on an iPad, and each redraw of the
  // ink is work for Skia); the tracing itself always uses the latest state.
  const frame = useRef<number | null>(null);
  const show = useCallback((next: TraceState) => {
    latest.current = next;
    frame.current ??= requestAnimationFrame(() => {
      frame.current = null;
      setState(latest.current);
    });
  }, []);
  useEffect(
    () => () => {
      if (frame.current !== null) cancelAnimationFrame(frame.current);
    },
    [],
  );
  // Touches wait for the restore, so it can never overwrite fresh tracing.
  const [ready, setReady] = useState(false);
  const done = isTraceDone(state, tracks);
  const inkFill = useMemo(() => ({ type: 'solid', color: inkColor(item) }) as const, [item]);

  useEffect(() => {
    let cancelled = false;
    loadTrace(db, item.id)
      .then((saved) => !cancelled && saved && show(restoreTrace(tracks, saved.state, saved.completed)))
      .catch((e: unknown) => console.warn('Could not restore tracing', e))
      .finally(() => !cancelled && setReady(true));
    return () => {
      cancelled = true;
    };
  }, [db, item.id, tracks, show]);

  const saver = useMemo(
    () =>
      createAutosaver<TraceState>(
        (s) => saveTrace(db, item.id, item.version, s, isTraceDone(s, tracks)),
        AUTOSAVE_DELAY_MS,
        (e) => console.warn('Could not save tracing', e),
      ),
    [db, item.id, item.version, tracks],
  );
  // Saved on every change the child makes (not on restore, which only re-reads what is already saved).
  const update = (next: TraceState) => {
    show(next);
    saver.schedule(next);
  };
  useEffect(() => {
    const sub = AppState.addEventListener('change', (next) => {
      if (next !== 'active') void saver.flush();
    });
    return () => {
      sub.remove();
      void saver.flush();
    };
  }, [saver]);
  useFocusEffect(
    useCallback(
      () => () => {
        void saver.flush();
      },
      [saver],
    ),
  );

  const still = useReducedMotion();
  const [pops, setPops] = useState<Celebration[]>([]);
  const [confetti, setConfetti] = useState<number | null>(null);
  const donePop = useCallback((key: number) => setPops((p) => p.filter((c) => c.key !== key)), []);

  // The finish colours the picture (owner 2026-12-28): its parts fill in one after another, in the page's own order;
  // a picture that reopens finished shows its colours straight away.
  const colours = useMemo(() => (item.set === 'pictures' ? pictureFills(item.colorPageId) : {}), [item]);
  const order = useMemo(() => page.regions.map((r) => r.id).filter((id) => colours[id]), [page, colours]);
  // Parts shown while the reveal plays (null when it is not playing: none before the finish, all after).
  const [revealing, setRevealing] = useState<number | null>(null);
  const shown = !done ? 0 : (revealing ?? order.length);
  const playing = revealing !== null;
  useEffect(() => {
    if (!playing) return;
    const step = Math.max(REVEAL_MIN_STEP_MS, Math.min(REVEAL_MAX_STEP_MS, REVEAL_MS / Math.max(1, order.length)));
    const timer = setInterval(() => setRevealing((n) => (n === null || n + 1 >= order.length ? null : n + 1)), step);
    return () => clearInterval(timer);
  }, [playing, order.length]);
  const fills = useMemo(() => Object.fromEntries(order.slice(0, shown).map((id) => [id, colours[id]!])), [order, shown, colours]);
  const doneConfetti = useCallback(() => setConfetti(null), []);

  const celebrateFinish = () => {
    // The colours fill in one by one (all at once with Reduce Motion).
    if (!still && order.length > 0) setRevealing(0);
    // The same finish as the other activities: confetti over the screen (owner 2026-11-29: the old star shower).
    if (!still) setConfetti(nextKey++);
    haptic.success();
    noteFinished();
    // Saved straight away, so the picker's check is there even if they leave at once.
    void saver.flush();
  };

  // Development builds only (simulator checks): `?demo=part` traces half the first stroke, `?demo=finish` plays the
  // finish as if the last stroke had just closed, `?demo=stars` plays a slow stroke-finish burst.
  const { demo } = useLocalSearchParams<{ demo?: string }>();
  useEffect(() => {
    if (!__DEV__ || !ready || !demo) return;
    const t = setTimeout(() => {
      if (demo === 'part') update({ stroke: 0, progress: (tracks[0]?.length ?? 0) / 2 });
      if (demo === 'stars') setPops((p) => [...p, { key: nextKey++, stars: popStars(400, 300, false, inkFill), duration: 4000 }]);
      if (demo === 'finish') {
        update({ stroke: tracks.length, progress: 0 });
        celebrateFinish();
      }
    }, 800);
    return () => clearTimeout(t);
    // Once, when the saved tracing has loaded.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, demo]);

  const onMove = (from: Point | null, to: Point, at: Point) => {
    if (!ready) return;
    const now = latest.current;
    const next = traceMove(tracks, now, from, to);
    if (next === now) return;
    update(next);
    if (next.stroke === now.stroke) return;
    // Each finished stroke pops stars where the finger is; the last one also gets the shower.
    setPops((p) => [...p, { key: nextKey++, stars: popStars(at.x, at.y, still, inkFill), duration: POP_MS }]);
    if (isTraceDone(next, tracks)) celebrateFinish();
    else haptic.light();
  };

  return (
    <Screen scenery="sky" bottomPadding={8} overlay={<ConfettiLayer playKey={confetti} onDone={doneConfetti} />}>
      <View style={compact ? styles.compactBody : styles.column}>
      {compact ? (
        <SideRail>
          <IconButton
            icon="back"
            tone="blue"
            accessibilityLabel={S.say.back}
            compactDiameter={RAIL_BUTTON}
            onPress={() =>
              item.set === 'pictures' ? router.dismissTo('/trace') : router.dismissTo({ pathname: '/trace/set/[set]', params: { set: item.set } })
            }
          />
          {done && (
            <IconButton
              icon="palette"
              tone="green"
              compactDiameter={RAIL_BUTTON}
              accessibilityLabel={S.say.nowColorIt}
              onPress={() => router.push({ pathname: '/color/[pageId]', params: { pageId: item.colorPageId } })}
            />
          )}
          <IconButton
            icon="reset"
            tone="teal"
            compactDiameter={RAIL_BUTTON}
            accessibilityLabel={S.say.traceAgain}
            disabled={state.stroke === 0 && state.progress === 0}
            onPress={() => update(START)}
          />
        </SideRail>
      ) : (
      <View style={styles.topBar}>
        <IconButton
          icon="back"
          tone="blue"
          accessibilityLabel={S.say.back}
          diameter={size.touchPrimary}
          onPress={() =>
            item.set === 'pictures' ? router.dismissTo('/trace') : router.dismissTo({ pathname: '/trace/set/[set]', params: { set: item.set } })
          }
        />
        <View style={styles.title} pointerEvents="none">
          <RainbowTitle title={traceTitle(item)} />
        </View>
        <View style={styles.actions}>
          {done && (
            <ToyButton
              tone="green"
              accessibilityLabel={S.say.nowColorIt}
              lip={8}
              onPress={() => router.push({ pathname: '/color/[pageId]', params: { pageId: item.colorPageId } })}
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
            accessibilityLabel={S.say.traceAgain}
            disabled={state.stroke === 0 && state.progress === 0}
            onPress={() => update(START)}
          />
        </View>
      </View>
      )}
      <View style={[styles.card, compact && styles.cardCompact]}>
        <PictureMotionView replayable motion={themeMotion(page.themeId)} playKey={confetti} style={styles.moving}>
          <TraceCanvas item={item} page={page} tracks={tracks} state={state} onMove={onMove} done={done} fills={fills} />
        </PictureMotionView>
        <StrokeStars items={pops} onDone={donePop} />
        {done && (
          <View style={styles.finish}>
            <IconButton
              icon="check"
              tone="green"
              accessibilityLabel={S.say.allDone}
              diameter={96} compactDiameter={RAIL_BUTTON}
              onPress={() =>
                item.set === 'pictures' ? router.dismissTo('/trace') : router.dismissTo({ pathname: '/trace/set/[set]', params: { set: item.set } })
              }
            />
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
