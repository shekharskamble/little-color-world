import * as Haptics from 'expo-haptics';
import { router, useFocusEffect } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { AppState, StyleSheet, Text, View } from 'react-native';
import { useReducedMotion } from 'react-native-reanimated';

import { S, traceTitle } from '@/i18n';
import type { ColoringPage } from '@/content/schema/page';
import type { TraceItem } from '@/content/schema/trace';
import { createAutosaver } from '@/engine/autosave';
import type { Point } from '@/engine/geometry/path';
import { isTraceDone, restoreTrace, START, traceMove, type TraceState } from '@/engine/tracing/trace';
import { CelebrationLayer, type Celebration } from '@/features/coloring/Celebration';
import { popStars } from '@/features/coloring/celebrationStars';
import { ConfettiLayer } from '@/features/coloring/Confetti';
import { loadTrace, saveTrace } from '@/persistence/tracingRepository';
import { Icon } from '@/ui/Icon';
import { finishFeedback } from '@/ui/feedback';
import { IconButton } from '@/ui/IconButton';
import { RainbowTitle } from '@/ui/RainbowTitle';
import { Screen } from '@/ui/Screen';
import { ToyButton } from '@/ui/ToyButton';
import { colors, radius, roundedFont, size, tones } from '@/ui/tokens';

import { TraceCanvas } from './TraceCanvas';
import { inkColor, traceGeometry } from './TraceInk';
import { useActivityMusic } from '@/features/music/useMenuMusic';
import { RAIL_BUTTON, useCompact } from '@/ui/compact';
import { SideRail } from '@/ui/SideRail';

const POP_MS = 1000;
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
 * Trace each stroke in order; when the last one is done, stars, then "Color it!" opens the item's coloring page.
 * Progress is saved as the child traces and restored on reopening (a finished item reopens finished).
 */
export function TraceScreen({ item, page }: { item: TraceItem; page: ColoringPage }) {
  useActivityMusic();
  // A phone in landscape (docs/IPHONE.md): the buttons in a column on the left, no title bar.
  const compact = useCompact();
  const db = useSQLiteContext();
  const { tracks } = traceGeometry(item);
  const [state, setState] = useState(START);
  // Touches wait for the restore, so it can never overwrite fresh tracing.
  const [ready, setReady] = useState(false);
  const done = isTraceDone(state, tracks);
  const inkFill = useMemo(() => ({ type: 'solid', color: inkColor(item) }) as const, [item]);

  useEffect(() => {
    let cancelled = false;
    loadTrace(db, item.id)
      .then((saved) => !cancelled && saved && setState(restoreTrace(tracks, saved.state, saved.completed)))
      .catch((e: unknown) => console.warn('Could not restore tracing', e))
      .finally(() => !cancelled && setReady(true));
    return () => {
      cancelled = true;
    };
  }, [db, item.id, tracks]);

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
    setState(next);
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
  const doneConfetti = useCallback(() => setConfetti(null), []);

  const onMove = (from: Point | null, to: Point, at: Point) => {
    if (!ready) return;
    const next = traceMove(tracks, state, from, to);
    if (next === state) return;
    update(next);
    if (next.stroke === state.stroke) return;
    // Each finished stroke pops stars where the finger is; the last one also gets the shower.
    setPops((p) => [...p, { key: nextKey++, stars: popStars(at.x, at.y, still, inkFill), duration: POP_MS }]);
    if (isTraceDone(next, tracks)) {
      // The same finish as the other activities: confetti over the screen (owner 2026-11-29: the old star shower).
      if (!still) setConfetti(nextKey++);
      haptic.success();
      // Saved straight away, so the picker's check is there even if they leave at once.
      void saver.flush();
    } else {
      haptic.light();
    }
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
        <TraceCanvas item={item} page={page} tracks={tracks} state={state} onMove={onMove} done={done} />
        <CelebrationLayer items={pops} onDone={donePop} />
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
