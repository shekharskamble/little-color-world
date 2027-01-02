import * as Haptics from 'expo-haptics';
import { router } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useReducedMotion } from 'react-native-reanimated';

import { S, pageTitle } from '@/i18n';
import type { NumberItem } from '@/content/schema/number';
import type { ColoringPage } from '@/content/schema/page';
import { displayFills, isNumberPictureDone, referenceFills, savedLabels } from '@/engine/colorByNumber/colorByNumber';
import { canUndo, isBlank } from '@/engine/coloring/history';
import { CelebrationLayer, type Celebration } from '@/features/coloring/Celebration';
import { popStars } from '@/features/coloring/celebrationStars';
import { ColoringCanvas } from '@/features/coloring/ColoringCanvas';
import { ConfettiLayer } from '@/features/coloring/Confetti';
import { PictureMotionView, themeMotion } from '@/features/coloring/PictureMotion';
import { ResetSheet } from '@/features/coloring/ResetSheet';
import { useColoringSession } from '@/features/coloring/useColoringSession';
import { PageThumbnail } from '@/render/PageThumbnail';
import { noteFinished } from '@/features/settings/grownUps';
import { finishFeedback } from '@/ui/feedback';
import { IconButton } from '@/ui/IconButton';
import { RainbowTitle } from '@/ui/RainbowTitle';
import { RAIL_BUTTON, useCompact } from '@/ui/compact';
import { FitPage } from '@/ui/FitPage';
import { Screen } from '@/ui/Screen';
import { SideRail } from '@/ui/SideRail';
import { colors, radius, roundedFont, shadow, size } from '@/ui/tokens';

import { NumberLabels } from './NumberLabels';
import { Tappable } from '@/ui/Tappable';
import { useActivityMusic } from '@/features/music/useMenuMusic';

const TOP_BUTTON = size.touchPrimary;
const PAINT = 76;
/** On a phone in landscape (docs/IPHONE.md): six paints in two columns beside the picture. */
const PAINT_COMPACT = 52;
const POP_MS = 1000;

// Most iPads have no haptic engine; the calls are harmless there.
const haptic = {
  light: () => void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {}),
  // The ta-da and success haptic, the same in every mode (src/ui/feedback.ts).
  success: finishFeedback,
};

/** Where a Color by Number picture's colouring is saved: apart from the same page's free colouring. */
export const numberSaveId = (item: NumberItem) => `number:${item.id}`;

let nextKey = 1;

/**
 * Color by Number (docs/UX.md): tap to fill with one of a few numbered plain paints. The parts with the picked number
 * glow with a pale tint of it; a wrong colour still fills (no grading); finishing every part plays the confetti and
 * shows the child's picture beside the reference.
 */
export function NumberScreen({ item, page }: { item: NumberItem; page: ColoringPage }) {
  useActivityMusic();
  const { state, dispatch, ready } = useColoringSession(page, numberSaveId(item));
  const compact = useCompact();
  const [picked, setPicked] = useState(1);
  const [pops, setPops] = useState<Celebration[]>([]);
  const [confetti, setConfetti] = useState<number | null>(null);
  const [finished, setFinished] = useState(false);
  const [showReference, setShowReference] = useState(false);
  const [confirmingReset, setConfirmingReset] = useState(false);
  const reduceMotion = useReducedMotion();

  // Worked out when the picture was added (searching the shapes here took seconds on an iPad).
  const labels = useMemo(() => savedLabels(item), [item]);
  const reference = useMemo(() => referenceFills(item), [item]);
  const shown = useMemo(() => displayFills(item, state.fills, picked), [item, state.fills, picked]);
  const donePop = useCallback((key: number) => setPops((p) => p.filter((c) => c.key !== key)), []);
  const doneConfetti = useCallback(() => setConfetti(null), []);

  const onRegionTap = (regionId: string, at: { x: number; y: number }) => {
    // Preset parts (eyes, dots) are already coloured; only numbered parts take paint.
    if (item.parts[regionId] === undefined) return;
    const fill = { type: 'solid' as const, color: item.palette[picked - 1]! };
    const before = state.fills;
    dispatch({ type: 'fill', regionId, fill });
    setPops((p) => [...p, { key: nextKey++, stars: popStars(at.x, at.y, reduceMotion, fill), duration: POP_MS }]);
    // Only the child's own fill that completes the picture celebrates, never load, undo or redo.
    if (!isNumberPictureDone(item, before) && isNumberPictureDone(item, { ...before, [regionId]: fill })) {
      if (!reduceMotion) setConfetti(nextKey++);
      setFinished(true);
      haptic.success();
      noteFinished();
    } else {
      haptic.light();
    }
  };

  const backButton = (
    <IconButton icon="back" tone="blue" accessibilityLabel={S.say.back} diameter={TOP_BUTTON} compactDiameter={RAIL_BUTTON} onPress={() => router.dismissTo('/numbers')} />
  );
  const undoButton = (
    <IconButton
      icon="undo"
      tone="orange"
      diameter={TOP_BUTTON}
      compactDiameter={RAIL_BUTTON}
      accessibilityLabel={S.say.undo}
      disabled={!canUndo(state)}
      onPress={() => dispatch({ type: 'undo' })}
    />
  );
  const resetButton = (
    <IconButton
      icon="reset"
      tone="teal"
      diameter={TOP_BUTTON}
      compactDiameter={RAIL_BUTTON}
      accessibilityLabel={S.say.startOver}
      disabled={isBlank(state)}
      onPress={() => setConfirmingReset(true)}
    />
  );

  const canvasCard = (
    <View style={[styles.canvasCard, compact && styles.canvasCardCompact]}>
      <PictureMotionView replayable motion={themeMotion(page.themeId)} playKey={confetti} style={styles.moving}>
        <ColoringCanvas
          page={page}
          fills={shown}
          strokes={[]}
          enabled={ready}
          brush={null}
          eraser={false}
          onRegionTap={onRegionTap}
          onStroke={() => {}}
          overlay={<NumberLabels item={item} labels={labels} fills={state.fills} />}
          zoomable
        />
      </PictureMotionView>
      <CelebrationLayer items={pops} onDone={donePop} />
    </View>
  );

  return (
    <Screen scenery="sky" bottomPadding={8} overHomeBar={compact} overlay={<ConfettiLayer playKey={confetti} onDone={doneConfetti} />}>
      {/* A phone in landscape (docs/IPHONE.md, "side rails") has no title bar: its buttons go down the left. */}
      {!compact && (
        <View style={styles.topBar}>
          {backButton}
          <View style={styles.title}>
            <RainbowTitle title={pageTitle(page)} subtitle={S.play.numbers} />
          </View>
          <View style={styles.topActions}>
            {undoButton}
            {resetButton}
          </View>
        </View>
      )}
      <View style={[styles.body, compact && styles.bodyCompact]}>
        {compact && (
          <SideRail>
            {backButton}
            {undoButton}
            {resetButton}
          </SideRail>
        )}
        {/* On a phone the card takes the page's shape, so the whole picture shows (the canvas covers its card). */}
        {compact ? (
          <FitPage aspect={page.viewBox[2] / page.viewBox[3]} extraHeight={4}>
            {canvasCard}
          </FitPage>
        ) : (
          canvasCard
        )}
        <View style={[styles.side, compact && styles.sideCompact]}>
          {/* The finished picture to copy; a tap shows it big. */}
          <Tappable
            accessibilityRole="button"
            accessibilityLabel={S.say.showBig}
            onPress={() => setShowReference(true)}
            style={[styles.referenceCard, compact && styles.referenceCardCompact]}
          >
            <PageThumbnail page={page} fills={reference} fit="content" style={styles.referenceThumb} />
          </Tappable>
          <View style={[styles.paints, compact && styles.paintsCompact]}>
            {item.palette.map((color, i) => {
              const n = i + 1;
              const on = n === picked;
              return (
                <Tappable
                  key={n}
                  accessibilityRole="button"
                  accessibilityLabel={S.say.paintNumber(n)}
                  accessibilityState={{ selected: on }}
                  onPress={() => setPicked(n)}
                  style={[styles.paint, compact && styles.paintCompact, { backgroundColor: color }, on && (compact ? styles.paintOnCompact : styles.paintOn)]}
                >
                  <OutlinedNumber n={n} small={compact} />
                </Tappable>
              );
            })}
          </View>
        </View>
        {showReference && (
          <Tappable accessibilityLabel={S.say.closeBig} onPress={() => setShowReference(false)} style={[StyleSheet.absoluteFill, styles.backdrop]}>
            <View style={styles.bigCard}>
              <PageThumbnail page={page} fills={reference} fit="content" style={styles.bigThumb} />
            </View>
          </Tappable>
        )}
        {finished && (
          // Their picture beside the reference: a happy ending whatever colours they used (no grading, docs/UX.md).
          <View style={[StyleSheet.absoluteFill, styles.backdrop]}>
            <View style={[styles.finishCard, compact && styles.finishCardCompact]}>
              <View style={[styles.finishPictures, compact && styles.finishPicturesCompact]}>
                <PageThumbnail page={page} fills={displayFills(item, state.fills, null)} fit="content" style={[styles.finishThumb, compact && styles.finishThumbCompact]} />
                <PageThumbnail page={page} fills={reference} fit="content" style={[styles.finishThumb, compact && styles.finishThumbCompact]} />
              </View>
              <IconButton icon="check" tone="green" accessibilityLabel={S.say.allDone} diameter={120} compactDiameter={RAIL_BUTTON} onPress={() => router.dismissTo('/numbers')} />
            </View>
          </View>
        )}
      </View>
      <ResetSheet
        visible={confirmingReset}
        page={page}
        onCancel={() => setConfirmingReset(false)}
        onConfirm={() => {
          dispatch({ type: 'reset' });
          setFinished(false);
          setConfirmingReset(false);
        }}
      />
    </Screen>
  );
}

/** Offsets for the outline copies, in points: a thin ring of ink all round. */
const OUTLINE = [-2, 0, 2].flatMap((x) => [-2, 0, 2].map((y) => ({ x, y }))).filter((o) => o.x !== 0 || o.y !== 0);

/** A paint's number: white with a thin ink outline, the same on every colour, light or dark (owner 2026-11-26). */
function OutlinedNumber({ n, small = false }: { n: number; small?: boolean }) {
  return (
    <View accessible={false}>
      {OUTLINE.map((o, i) => (
        <Text
          key={i}
          style={[styles.paintNumber, small && styles.paintNumberCompact, styles.paintNumberOutline, { transform: [{ translateX: o.x }, { translateY: o.y }] }]}
        >
          {n}
        </Text>
      ))}
      <Text style={[styles.paintNumber, small && styles.paintNumberCompact]}>{n}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  topBar: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 24, marginBottom: 16 },
  title: { flex: 1, minWidth: 0 },
  topActions: { flexDirection: 'row', gap: 20 },
  body: { flex: 1, flexDirection: 'row', gap: 16 },
  moving: { flex: 1 },
  canvasCard: {
    flex: 1,
    backgroundColor: colors.bgCard,
    borderRadius: radius.card + 4,
    borderBottomWidth: size.lip,
    borderColor: colors.sand,
    overflow: 'hidden',
  },
  side: { width: 200, gap: 16, alignItems: 'center' },
  referenceCard: { width: 200, height: 150, backgroundColor: colors.bgCard, borderRadius: 20, borderWidth: 4, borderColor: colors.sand, overflow: 'hidden', padding: 6, ...shadow },
  referenceThumb: { flex: 1 },
  paints: { flex: 1, flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', alignContent: 'center', gap: 16 },
  paint: { width: PAINT, height: PAINT, borderRadius: PAINT / 2, borderWidth: 4, borderColor: '#FFFFFF', alignItems: 'center', justifyContent: 'center', ...shadow },
  // The picked paint: a thick ink ring and a little bigger, like the colouring palette.
  paintOn: { borderColor: colors.ink, borderWidth: 6, transform: [{ scale: 1.12 }] },
  paintNumber: { fontFamily: roundedFont, fontSize: 36, fontWeight: '900', color: '#FFFFFF' },
  paintNumberOutline: { position: 'absolute', color: colors.ink },
  backdrop: { backgroundColor: 'rgba(42,39,51,0.35)', alignItems: 'center', justifyContent: 'center', borderRadius: radius.card },
  bigCard: { width: '80%', height: '85%', backgroundColor: colors.bgCard, borderRadius: radius.card, padding: 24, ...shadow },
  bigThumb: { flex: 1 },
  finishCard: { backgroundColor: colors.bgCard, borderRadius: radius.card, padding: 32, alignItems: 'center', gap: 28, ...shadow },
  finishPictures: { flexDirection: 'row', gap: 32 },
  finishThumb: { width: 360, height: 270, borderRadius: 20, borderWidth: 3, borderColor: colors.sand, overflow: 'hidden' },
  // Phone (compact) layout, docs/IPHONE.md.
  bodyCompact: { gap: 8 },
  canvasCardCompact: { borderRadius: 22, borderBottomWidth: 4 },
  sideCompact: { width: 2 * PAINT_COMPACT + 28, gap: 8 },
  referenceCardCompact: { width: 2 * PAINT_COMPACT + 28, height: 84, borderRadius: 14, borderWidth: 3, padding: 4 },
  paintsCompact: { gap: 10, alignContent: 'flex-start' },
  paintCompact: { width: PAINT_COMPACT, height: PAINT_COMPACT, borderRadius: PAINT_COMPACT / 2, borderWidth: 3 },
  paintOnCompact: { borderColor: colors.ink, borderWidth: 4, transform: [{ scale: 1.08 }] },
  paintNumberCompact: { fontSize: 24 },
  finishCardCompact: { padding: 14, gap: 10, borderRadius: 24 },
  finishPicturesCompact: { gap: 14 },
  finishThumbCompact: { width: 200, height: 150, borderRadius: 14 },
});
