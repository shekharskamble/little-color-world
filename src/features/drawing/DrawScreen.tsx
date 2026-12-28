import * as Haptics from 'expo-haptics';
import { router, useLocalSearchParams } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useEffect, useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';

import { S } from '@/i18n';
import { canRedo, canUndo, isBlank, type Stroke } from '@/engine/coloring/history';
import { DRAFT_ID, DRAW_CANVAS, ERASER_WIDTH, hasInk, INK, PEN_WIDTH, type PenSize } from '@/engine/drawing/drawingPage';
import { ColoringCanvas } from '@/features/coloring/ColoringCanvas';
import { ResetSheet } from '@/features/coloring/ResetSheet';
import { useColoringSession } from '@/features/coloring/useColoringSession';
import { useActivityMusic } from '@/features/music/useMenuMusic';
import { RAIL_BUTTON, useCompact } from '@/ui/compact';
import { FitPage } from '@/ui/FitPage';
import { Icon } from '@/ui/Icon';
import { IconButton } from '@/ui/IconButton';
import { RainbowTitle } from '@/ui/RainbowTitle';
import { Screen } from '@/ui/Screen';
import { SIDE_RAIL_GAP } from '@/ui/SideRail';
import { Tappable } from '@/ui/Tappable';
import { colors, radius, roundedFont, size } from '@/ui/tokens';
import { ToyButton } from '@/ui/ToyButton';

import { finishDrawing } from './drawings';

type DrawTool = PenSize | 'eraser';
const PENS: readonly PenSize[] = ['thin', 'medium', 'thick'];
const TOP_BUTTON = size.touchPrimary;

const tap = () => void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});

/**
 * Free Drawing, step 1 (docs/UX.md "Free Drawing"): the child draws with a dark pen (three sizes) on a blank page, can
 * rub lines out, undo, redo and start over, then taps the big green ✓. The drawing becomes a page (its closed shapes and
 * the paper round them are parts) and opens in the colouring screen, with the bucket, brushes and glitter. The drawing in
 * progress autosaves like any picture, so leaving and coming back keeps it.
 */
export function DrawScreen() {
  useActivityMusic();
  const db = useSQLiteContext();
  const compact = useCompact();
  const { state, dispatch, ready } = useColoringSession(DRAW_CANVAS, DRAFT_ID);
  const [tool, setTool] = useState<DrawTool>('medium');
  const [confirmingReset, setConfirmingReset] = useState(false);
  const [working, setWorking] = useState(false);

  const brush = tool === 'eraser' ? { color: '#FFFFFF', width: ERASER_WIDTH } : { color: INK, width: PEN_WIDTH[tool] };
  const onStroke = (stroke: Stroke) => {
    dispatch({ type: 'stroke', stroke: tool === 'eraser' ? { ...stroke, erase: true } : stroke });
    tap();
  };
  const canFinish = ready && !working && hasInk(state.strokes);

  // Development builds only: `?demo=1` draws a house and a sun, as a child might, for simulator checks; release builds
  // ignore it. The tick is then tapped by hand, or by `?demo=finish`.
  const { demo } = useLocalSearchParams<{ demo?: string }>();
  useEffect(() => {
    if (!__DEV__ || !demo || !ready) return;
    const timer = setTimeout(() => {
      for (const points of DEMO_LINES) dispatch({ type: 'stroke', stroke: { regionId: 'paper', color: INK, width: PEN_WIDTH.medium, points } });
    }, 0);
    return () => clearTimeout(timer);
  }, [demo, ready, dispatch]);

  const finish = () => {
    if (!canFinish) return;
    setWorking(true);
    // A frame for "Getting your picture ready…" to appear before the converter runs.
    setTimeout(() => {
      finishDrawing(db, state.strokes)
        .then((pageId) => {
          dispatch({ type: 'reset' });
          router.replace({ pathname: '/color/[pageId]', params: { pageId } });
        })
        .catch((e: unknown) => {
          console.warn('Could not finish the drawing', e);
          setWorking(false);
        });
    }, 50);
  };

  useEffect(() => {
    if (!__DEV__ || demo !== 'finish' || !canFinish) return;
    const timer = setTimeout(finish, 400);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once the demo lines are in
  }, [demo, canFinish]);

  const back = (
    <IconButton icon="back" tone="blue" accessibilityLabel={S.say.back} diameter={TOP_BUTTON} compactDiameter={RAIL_BUTTON} onPress={() => router.dismissTo('/draw')} />
  );
  const undo = (
    <IconButton icon="undo" tone="orange" diameter={TOP_BUTTON} compactDiameter={RAIL_BUTTON} accessibilityLabel={S.say.undo} disabled={!canUndo(state)} onPress={() => dispatch({ type: 'undo' })} />
  );
  const redo = (
    <IconButton icon="redo" tone="purple" diameter={TOP_BUTTON} compactDiameter={RAIL_BUTTON} accessibilityLabel={S.say.redo} disabled={!canRedo(state)} onPress={() => dispatch({ type: 'redo' })} />
  );
  const reset = (
    <IconButton icon="reset" tone="teal" diameter={TOP_BUTTON} compactDiameter={RAIL_BUTTON} accessibilityLabel={S.say.startOver} disabled={isBlank(state)} onPress={() => setConfirmingReset(true)} />
  );
  const canvas = (
    <View style={[styles.canvasCard, compact && styles.canvasCardCompact]}>
      <ColoringCanvas
        page={DRAW_CANVAS}
        fills={state.fills}
        strokes={state.strokes}
        enabled={ready && !working}
        brush={brush}
        eraser={false}
        onRegionTap={() => {}}
        onStroke={onStroke}
      />
    </View>
  );
  const tools = (
    <View style={[styles.tools, compact && styles.toolsCompact]}>
      {PENS.map((p) => (
        <ToolChoice key={p} selected={tool === p} label={S.draw[p]} compact={compact} onPress={() => setTool(p)}>
          <View style={[styles.penDot, { width: PEN_WIDTH[p] * (compact ? 0.7 : 1), height: PEN_WIDTH[p] * (compact ? 0.7 : 1) }]} />
        </ToolChoice>
      ))}
      <ToolChoice selected={tool === 'eraser'} label={S.say.tools.eraser} compact={compact} onPress={() => setTool('eraser')}>
        <Icon name="eraserColor" size={compact ? 34 : 50} color={colors.ink} strokeWidth={3} />
      </ToolChoice>
      <View style={styles.flex} />
      <ToyButton
        tone="green"
        accessibilityLabel={S.say.nowColorIt}
        disabled={!canFinish}
        onPress={finish}
        style={compact ? styles.doneCompact : styles.done}
      >
        <Icon name="check" size={compact ? 34 : 54} color="#FFFFFF" strokeWidth={7} />
      </ToyButton>
    </View>
  );
  const overlay = working && (
    <View style={styles.working} accessibilityLiveRegion="polite">
      <View style={styles.workingCard}>
        <ActivityIndicator size="large" color={colors.ink} />
        <Text style={styles.workingText}>{S.draw.working}</Text>
      </View>
    </View>
  );
  const sheet = (
    <ResetSheet
      visible={confirmingReset}
      page={DRAW_CANVAS}
      onCancel={() => setConfirmingReset(false)}
      onConfirm={() => {
        dispatch({ type: 'reset' });
        setConfirmingReset(false);
      }}
    />
  );

  if (compact) {
    return (
      <Screen scenery="sky" bottomPadding={8} overHomeBar overlay={overlay}>
        <View style={styles.compactBody}>
          <View style={styles.compactRail}>
            {back}
            {undo}
            {redo}
            {reset}
          </View>
          <FitPage aspect={DRAW_CANVAS.viewBox[2] / DRAW_CANVAS.viewBox[3]} extraHeight={4}>
            {canvas}
          </FitPage>
          {tools}
        </View>
        {sheet}
      </Screen>
    );
  }
  return (
    <Screen scenery="sky" bottomPadding={8} overlay={overlay}>
      <View style={styles.topBar}>
        {back}
        <View style={styles.title}>
          <RainbowTitle title={S.pick.draw} />
        </View>
        <View style={styles.topActions}>
          {undo}
          {redo}
          {reset}
        </View>
      </View>
      <View style={styles.body}>
        {canvas}
        {tools}
      </View>
      {sheet}
    </Screen>
  );
}

/** The demo drawing (dev only): a wobbly house with a door, a sun, and a line of ground, in page units. */
const DEMO_LINES: number[][] = [
  [260, 380, 420, 230, 580, 380, 260, 384],
  [290, 380, 286, 600, 556, 604, 552, 386],
  [390, 600, 392, 500, 460, 498, 462, 600],
  ...[0].map(() => Array.from({ length: 33 }, (_, i) => [800 + 80 * Math.cos((i / 32) * 2 * Math.PI), 180 + 80 * Math.sin((i / 32) * 2 * Math.PI)]).flat().map(Math.round)),
  [40, 640, 300, 630, 600, 645, 990, 635],
];

/** A round tool button: white, ringed in ink when picked. */
function ToolChoice({
  selected,
  label,
  compact,
  onPress,
  children,
}: {
  selected: boolean;
  label: string;
  compact: boolean;
  onPress: () => void;
  children: React.ReactNode;
}) {
  return (
    <Tappable accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ selected }} onPress={onPress}>
      {({ pressed }) => (
        <View
          style={[
            styles.choice,
            compact && styles.choiceCompact,
            selected && styles.choiceOn,
            { transform: [{ scale: pressed ? 0.94 : 1 }] },
          ]}
        >
          {children}
        </View>
      )}
    </Tappable>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  topBar: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 24, marginBottom: 16 },
  title: { flex: 1, minWidth: 0 },
  topActions: { flexDirection: 'row', gap: 20 },
  body: { flex: 1, flexDirection: 'row', gap: 12 },
  canvasCard: {
    flex: 1,
    backgroundColor: colors.bgCard,
    borderRadius: radius.card + 4,
    borderBottomWidth: size.lip,
    borderColor: colors.sand,
    overflow: 'hidden',
  },
  canvasCardCompact: { borderRadius: 22, borderBottomWidth: 4 },
  tools: {
    width: 132,
    alignItems: 'center',
    gap: 18,
    paddingVertical: 18,
    borderRadius: radius.card,
    backgroundColor: colors.bgCard,
    borderBottomWidth: size.lip,
    borderColor: colors.sand,
  },
  toolsCompact: { width: 76, gap: 8, paddingVertical: 8, borderRadius: 20, borderBottomWidth: 4 },
  choice: {
    width: 92,
    height: 92,
    borderRadius: 46,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FFFFFF',
    borderWidth: 4,
    borderColor: colors.sand,
  },
  choiceCompact: { width: 58, height: 58, borderRadius: 29, borderWidth: 3 },
  choiceOn: { borderColor: colors.ink, borderWidth: 6 },
  penDot: { borderRadius: 999, backgroundColor: INK },
  done: { width: 104, height: 104 + size.lip },
  doneCompact: { width: 62, height: 62 + 4 },
  compactBody: { flex: 1, flexDirection: 'row', gap: 8 },
  compactRail: { alignItems: 'center', gap: SIDE_RAIL_GAP, paddingTop: 2 },
  working: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(42,39,51,0.25)' },
  workingCard: { padding: 28, gap: 14, borderRadius: 28, backgroundColor: colors.bgCard, alignItems: 'center' },
  workingText: { fontFamily: roundedFont, fontSize: 22, fontWeight: '800', color: colors.ink },
});
