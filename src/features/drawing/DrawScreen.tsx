import { Canvas, Path, Skia } from '@shopify/react-native-skia';
import * as Haptics from 'expo-haptics';
import { router, useLocalSearchParams } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Image, StyleSheet, Text, View } from 'react-native';

import { S } from '@/i18n';
import { canRedo, canUndo, isBlank, type Stroke } from '@/engine/coloring/history';
import { DRAFT_ID, DRAW_CANVAS, ERASER_WIDTH, hasInk, INK, PEN_WIDTH, type PenSize } from '@/engine/drawing/drawingPage';
import { fingerToShape, SHAPES, shapeStroke, type ShapeId } from '@/engine/drawing/shapes';
import { ColoringCanvas } from '@/features/coloring/ColoringCanvas';
import { BUTTON_EDGE, RAIL, RAIL_W, RingButton, SIZE_DOT, TOOL_PICTURES } from '@/features/coloring/Palette';
import { RAIL_BASE } from '@/features/coloring/railFit';
import { railLayout, RING_GROW } from './railLayout';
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
import { colors, radius, roundedFont, size, tones } from '@/ui/tokens';
import { ToyButton } from '@/ui/ToyButton';

import { cuteDemo, DEMO_LINES } from './demoDrawing';
import { finishDrawing } from './drawings';

/** Free form, one of the five shapes, or the eraser (owner 2026-12-28: every shape its own button). */
type DrawTool = 'pen' | ShapeId | 'eraser';
const PENS: readonly PenSize[] = ['thin', 'medium', 'thick'];
/** The size dots, as on the colouring rail's brush sizes (Palette SIZE_DOT). */
const PEN_DOT: Record<PenSize, number> = { thin: SIZE_DOT.small, medium: SIZE_DOT.medium, thick: SIZE_DOT.large };
/** The colouring rail's sizes (railFit RAIL_BASE): tools 84, sizes 56; a phone uses a smaller scale. */
const SIZE_D = RAIL_BASE.small;
const COMPACT_SCALE = 0.62;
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
  const [tool, setTool] = useState<DrawTool>('pen');
  const [pen, setPen] = useState<PenSize>('medium');
  // The rail shrinks to fit a smaller iPad or a phone, as the colouring rail does.
  const [panelH, setPanelH] = useState(0);
  const [confirmingReset, setConfirmingReset] = useState(false);
  const [working, setWorking] = useState(false);

  // One width for everything (owner 2026-12-28): pen lines, shape outlines and the eraser.
  const brush = tool === 'eraser' ? { color: '#FFFFFF', width: ERASER_WIDTH[pen] } : { color: INK, width: PEN_WIDTH[pen] };
  // Shapes: press where it goes, drag to size it; the canvas shows it growing under the finger.
  const shapeTool = tool !== 'pen' && tool !== 'eraser' ? tool : null;
  const shapeFromFinger = useCallback(
    (finger: Stroke, lifted: boolean) => (shapeTool ? fingerToShape(shapeTool, finger, lifted) : finger),
    [shapeTool],
  );
  const onStroke = (stroke: Stroke) => {
    dispatch({ type: 'stroke', stroke: tool === 'eraser' ? { ...stroke, erase: true } : stroke });
    tap();
  };
  const canFinish = ready && !working && hasInk(state.strokes);

  // Development builds only: `?demo=1` draws a house and a sun, as a child might, for simulator checks; `?demo=cute` a
  // fuller scene for the store and social pictures (demoDrawing.ts), and `?demo=cutecolor` the same, finished and colored;
  // `?demo=shapes` places one of each shape. Release builds ignore it. The tick is then tapped by hand, or by `?demo=finish`.
  const { demo } = useLocalSearchParams<{ demo?: string }>();
  useEffect(() => {
    if (!__DEV__ || !demo || !ready) return;
    const timer = setTimeout(() => {
      const base = { regionId: 'paper', color: INK, width: PEN_WIDTH.medium };
      if (demo === 'shapes') {
        setTool('star');
        SHAPES.forEach((id, i) => dispatch({ type: 'stroke', stroke: shapeStroke(id, 130 + i * 190, 300 + (i % 2) * 220, 85, base) }));
        return;
      }
      if (demo === 'cute' || demo === 'cutecolor') {
        // The thin pen (owner 2026-12-29: neater than medium at store-screenshot size).
        for (const stroke of cuteDemo({ ...base, width: PEN_WIDTH.thin })) dispatch({ type: 'stroke', stroke });
        return;
      }
      for (const points of DEMO_LINES) dispatch({ type: 'stroke', stroke: { ...base, points } });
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
          // A dev demo drawing opens already colored (ColoringScreen `?demo=cute`).
          router.replace({ pathname: '/color/[pageId]', params: __DEV__ && demo === 'cutecolor' ? { pageId, demo: 'cute' } : { pageId } });
        })
        .catch((e: unknown) => {
          console.warn('Could not finish the drawing', e);
          setWorking(false);
        });
    }, 50);
  };

  useEffect(() => {
    if (!__DEV__ || (demo !== 'finish' && demo !== 'cutecolor') || !canFinish) return;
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
  // "Color it!" as in Trace and Dot to Dot (owner 2026-12-29: a child didn't know the plain ✓ meant "now colour it"). It
  // appears once there is something to colour, like theirs appear when the picture is done.
  const colorIt = canFinish && (
    <ToyButton
      tone="green"
      accessibilityLabel={S.say.nowColorIt}
      lip={8}
      onPress={finish}
      style={styles.colorIt}
      contentStyle={styles.colorItFace}
    >
      <Icon name="palette" size={36} color={tones.green.icon} strokeWidth={4.5} />
      <Text style={styles.colorItText}>{S.play.colorIt}</Text>
    </ToyButton>
  );
  const colorItCompact = canFinish && (
    <IconButton icon="palette" tone="green" compactDiameter={RAIL_BUTTON} accessibilityLabel={S.say.nowColorIt} onPress={finish} />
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
        shapeStroke={shapeTool ? shapeFromFinger : undefined}
      />
    </View>
  );
  // The colouring screen's tool rail, exactly (owner 2026-12-28): white circles with the sticker pictures on the light-blue
  // rail, the picked one ringed in ink; under a divider, the pen's three sizes as ink dots (shown while the pen is picked,
  // as the brush's sizes are). The big green tick sits under the rail.
  // One column of buttons, or two on a small screen, scaled so the rail and the tick fit the panel exactly.
  const layout = railLayout(panelH, compact ? COMPACT_SCALE : 1, compact ? 6 : 12, compact ? 4 : size.lip);
  const k = layout.scale;
  const sizeD = Math.round(SIZE_D * k);
  const circle = (d: number) => ({ width: d, height: d, borderRadius: d / 2 });
  const tools = (
    <View style={[styles.panel, compact && styles.panelCompact]} onLayout={(e) => setPanelH(e.nativeEvent.layout.height)}>
      <View style={[styles.rail, { width: layout.columns === 1 ? Math.round(RAIL_W * k) : layout.columns * (sizeD + RING_GROW) + 12 }]}>
        {/* Free form, then every shape; a divider; the widths, which apply to all of them and the eraser; the eraser last
            (owner 2026-12-28). All one size, the colouring rail's small buttons. */}
        <View style={styles.group}>
        <RingButton label={S.draw.freeForm} selected={tool === 'pen'} size={sizeD} onPress={() => setTool('pen')}>
          <View style={[styles.toolButton, circle(sizeD)]}>
            <Icon name="freeFormColor" size={sizeD * 0.78} color={INK} strokeWidth={4.5} />
          </View>
        </RingButton>
        {SHAPES.map((id) => (
          <RingButton key={id} label={S.draw.shapeNames[id]} selected={tool === id} size={sizeD} onPress={() => setTool(id)}>
            <View style={[styles.toolButton, circle(sizeD)]}>
              <ShapeGlyph shape={id} size={sizeD * 0.66} color={INK} />
            </View>
          </RingButton>
        ))}
        </View>
        <View style={styles.railDivider} />
        <View style={styles.group}>
        {PENS.map((p) => {
          const dot = Math.round(PEN_DOT[p] * k);
          return (
            <RingButton key={p} label={S.draw[p]} selected={pen === p} size={sizeD} onPress={() => setPen(p)}>
              <View style={[styles.toolButton, circle(sizeD)]}>
                <View style={{ width: dot, height: dot, borderRadius: dot / 2, backgroundColor: INK }} />
              </View>
            </RingButton>
          );
        })}
        </View>
        <View style={styles.railDivider} />
        <RingButton label={S.say.tools.eraser} selected={tool === 'eraser'} size={sizeD} onPress={() => setTool('eraser')}>
          <View style={[styles.toolButton, circle(sizeD)]}>
            <Image source={TOOL_PICTURES.eraser} style={{ width: sizeD * 0.76, height: sizeD * 0.76 }} accessible={false} />
          </View>
        </RingButton>
      </View>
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
            {colorItCompact}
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
          {colorIt}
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

/** A shape drawn small, as its outline in `color`, for the rail's buttons. */
function ShapeGlyph({ shape, size: d, color }: { shape: ShapeId; size: number; color: string }) {
  const path = useMemo(() => {
    const s = shapeStroke(shape, d / 2, d / 2, d * 0.42, { regionId: 'glyph', color, width: 1 });
    let svg = '';
    for (let i = 0; i + 1 < s.points.length; i += 2) svg += `${i === 0 ? 'M' : 'L'}${s.points[i]} ${s.points[i + 1]}`;
    return Skia.Path.MakeFromSVGString(svg);
  }, [shape, d, color]);
  if (!path) return null;
  return (
    <Canvas style={{ width: d, height: d }} pointerEvents="none">
      <Path path={path} style="stroke" strokeWidth={Math.max(2.5, d * 0.09)} strokeJoin="round" strokeCap="round" color={color} />
    </Canvas>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  topBar: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 24, marginBottom: 16 },
  title: { flex: 1, minWidth: 0 },
  topActions: { flexDirection: 'row', alignItems: 'center', gap: 20 },
  colorIt: { height: size.touchPrimary },
  colorItFace: { flexDirection: 'row', gap: 10, paddingHorizontal: 26 },
  colorItText: { fontFamily: roundedFont, fontSize: 28, fontWeight: '900', color: colors.bgCard },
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
  // As the colouring palette: a white card with the sand lip holding the light-blue rail.
  panel: { alignItems: 'center', backgroundColor: colors.bgCard, borderRadius: 32, borderBottomWidth: size.lip, borderColor: colors.sand, padding: 12, gap: 12 },
  panelCompact: { borderRadius: 20, borderBottomWidth: 4, padding: 6, gap: 6 },
  rail: { alignItems: 'center', backgroundColor: RAIL, borderRadius: 28, paddingVertical: 10 },
  // A group of buttons: one column, or rows of two when the rail is two columns wide.
  group: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', alignSelf: 'stretch' },
  railDivider: { width: 56, height: 4, marginVertical: 8, borderRadius: 2, backgroundColor: '#9FCFE6' },
  toolButton: { backgroundColor: '#FFFFFF', borderWidth: BUTTON_EDGE, borderColor: '#9FCFE6', alignItems: 'center', justifyContent: 'center' },
  compactBody: { flex: 1, flexDirection: 'row', gap: 8 },
  compactRail: { alignItems: 'center', gap: SIDE_RAIL_GAP, paddingTop: 2 },
  working: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(42,39,51,0.25)' },
  workingCard: { padding: 28, gap: 14, borderRadius: 28, backgroundColor: colors.bgCard, alignItems: 'center' },
  workingText: { fontFamily: roundedFont, fontSize: 22, fontWeight: '800', color: colors.ink },
});
