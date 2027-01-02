import * as Haptics from "expo-haptics";
import { Skia } from "@shopify/react-native-skia";
import { router, useLocalSearchParams } from "expo-router";
import { useCallback, useEffect, useMemo, useState } from "react";
import { Image, StyleSheet, View } from "react-native";
import Animated, {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSequence,
  withTiming,
} from "react-native-reanimated";

import { S, pageTitle, pageSubtitle } from "@/i18n";
import type { FillStyle } from "@/content/schema/fill";
import type { ColoringPage } from "@/content/schema/page";
import { DRAWINGS_THEME } from "@/content/registry";
import { getTrace } from "@/content/traces";
import { isComplete, requiredRegionIds } from "@/engine/coloring/completion";
import {
  canRedo,
  canUndo,
  isBlank,
  type Stroke,
} from "@/engine/coloring/history";
import { finishFeedback } from "@/ui/feedback";
import { IconButton } from "@/ui/IconButton";
import { RainbowTitle } from "@/ui/RainbowTitle";
import { RAIL_BUTTON, useCompact } from "@/ui/compact";
import { FitPage } from "@/ui/FitPage";
import { Screen } from "@/ui/Screen";
import { SIDE_RAIL_GAP } from "@/ui/SideRail";
import { ToyButton } from "@/ui/ToyButton";
import { colors, radius, size } from "@/ui/tokens";

import { CelebrationLayer, type Celebration } from "./Celebration";
import { popStars } from "./celebrationStars";
import { ConfettiLayer } from "./Confetti";
import { PictureMotionView, themeMotion } from "./PictureMotion";
import { ColoringCanvas } from "./ColoringCanvas";
import { Palette, type Tool } from "./Palette";
import { PaletteCompact } from "./PaletteCompact";
import { BRUSH_WIDTH, INITIAL_TOOL, PENCIL_WIDTH, TODDLER_PALETTE, bucketFill, finishFor, strokePen } from "./swatches";
import { CUTE_PAINT } from "@/features/drawing/demoDrawing";
import { ResetSheet } from "./ResetSheet";
import { SnapshotSheet } from "./SnapshotSheet";
import { useColoringSession } from "./useColoringSession";
import { useCountColored } from "./useCountColored";
import { useActivityMusic } from "@/features/music/useMenuMusic";

/** The card's 3D lip, the same as the palette panel's so their bottoms line up. */
const CARD_LIP = size.lip;
/** The card's lip on a phone. */
const COMPACT_CARD_LIP = 4;
const POP_MS = 1000;
/** Top-bar buttons: big, and each its own bright colour so a child can tell them apart without reading. */
const TOP_BUTTON = size.touchPrimary;
// Metro bundles images through require.
const CAMERA_PICTURE = require("../../../assets/images/camera.png");

// Most iPads have no haptic engine; the calls are harmless there.
const haptic = {
  light: () =>
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {}),
  medium: () =>
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(
      () => {},
    ),
  // The ta-da and success haptic, the same in every mode (src/ui/feedback.ts).
  success: finishFeedback,
};

let nextKey = 1;

/** What a pen stroke's stars look like: glittery for the glitter pen, the stroke's colour otherwise. */
const strokeStarFill = (stroke: Stroke): FillStyle =>
  stroke.pen === "glitter"
    ? { type: "texture", textureId: "glitter", color: stroke.color }
    : { type: "solid", color: stroke.color };

export function ColoringScreen({ page }: { page: ColoringPage }) {
  useActivityMusic();
  const { state, dispatch, ready } = useColoringSession(page);
  useCountColored(page, state);
  const compact = useCompact();
  const [tool, setTool] = useState<Tool>(INITIAL_TOOL);
  const [confirmingReset, setConfirmingReset] = useState(false);
  const [snapping, setSnapping] = useState(false);

  // Development builds only: `?demo=cute` colors Free Drawing's cute demo (drawing/demoDrawing.ts) for screenshots.
  const { demo } = useLocalSearchParams<{ demo?: string }>();
  useEffect(() => {
    if (!__DEV__ || demo !== "cute" || !ready) return;
    for (const [x, y, name] of CUTE_PAINT) {
      const region = page.regions.find((r) => !r.locked && Skia.Path.MakeFromSVGString(r.d)?.contains(x, y));
      const swatch = TODDLER_PALETTE.find((s) => s.name === name);
      if (region && swatch) dispatch({ type: "fill", regionId: region.id, fill: swatch.fill });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once, when the session is ready
  }, [demo, ready]);

  const required = useMemo(() => requiredRegionIds(page), [page]);
  const reduceMotion = useReducedMotion();
  const [pops, setPops] = useState<Celebration[]>([]);
  // The whole-picture confetti (owner 2026-11-26: the star shower "looks ugly"); a new key plays it again.
  const [confetti, setConfetti] = useState<number | null>(null);
  const donePop = useCallback(
    (key: number) => setPops((p) => p.filter((c) => c.key !== key)),
    [],
  );
  const doneConfetti = useCallback(() => setConfetti(null), []);

  // Stars are painted with whatever the child just used: a colour, pattern, rainbow, gloss or glitter.
  const pop = (at: { x: number; y: number }, fill: FillStyle) =>
    setPops((p) => [
      ...p,
      {
        key: nextKey++,
        stars: popStars(at.x, at.y, reduceMotion, fill),
        duration: POP_MS,
      },
    ]);

  const onRegionTap = (regionId: string, at: { x: number; y: number }) => {
    // A tap with a pen selected never reaches here: the canvas paints a dot instead.
    if (tool.tool === "eraser") {
      dispatch({ type: "erase", regionId });
      haptic.light();
      return;
    }
    const fill = bucketFill(finishFor(tool, "bucket"), tool);
    dispatch({ type: "fill", regionId, fill });
    // Every fill (and brush stroke) gets a star pop; finishing the whole picture gets the confetti. It fires only on the
    // child's own fill that completes it, never on load, undo or redo.
    pop(at, fill);
    const finished =
      !isComplete(state.fills, required) &&
      isComplete({ ...state.fills, [regionId]: fill }, required);
    if (finished) {
      // Confetti is all motion, so with reduced motion the finish is only the haptic.
      if (!reduceMotion) setConfetti(nextKey++);
      haptic.success();
    } else {
      haptic.light();
    }
  };
  const onStroke = (stroke: Stroke, at: { x: number; y: number }) => {
    dispatch({ type: "stroke", stroke });
    pop(at, strokeStarFill(stroke));
    haptic.light();
  };
  // The brush and pencil paint with a drag. The eraser is not a brush: any touch clears one part (onRegionTap).
  const brush =
    tool.tool === "brush" || tool.tool === "pencil"
      ? {
          color: tool.color.fill.color,
          width: tool.tool === "pencil" ? PENCIL_WIDTH : BRUSH_WIDTH[tool.size],
          pen: strokePen(tool, tool.tool),
        }
      : null;

  // Camera: a quick white flash over the picture, a firm tap, then the photo preview.
  const flash = useSharedValue(0);
  const flashStyle = useAnimatedStyle(() => ({ opacity: flash.get() }));
  const takePhoto = () => {
    flash.set(
      withSequence(
        withTiming(0.9, { duration: 60 }),
        withTiming(0, { duration: 320 }),
      ),
    );
    haptic.medium();
    setTimeout(() => setSnapping(true), 220);
  };
  const closeSnapshot = useCallback(() => setSnapping(false), []);

  // Back always goes up one level (this picture's theme, or its tracing set), however many pictures were opened.
  const goBack = () => {
    const traced = getTrace(page.id);
    // A child's own drawing (Free Drawing) goes back to their drawings.
    if (page.themeId === DRAWINGS_THEME.id) router.dismissTo("/draw");
    else if (traced) router.dismissTo({ pathname: "/trace/set/[set]", params: { set: traced.set } });
    else router.dismissTo({ pathname: "/themes/[themeId]", params: { themeId: page.themeId } });
  };
  const backButton = (
    <IconButton icon="back" tone="blue" accessibilityLabel={S.say.back} diameter={TOP_BUTTON} compactDiameter={RAIL_BUTTON} onPress={goBack} />
  );
  // The owner's yellow toy-camera picture (assets/images/camera.png) on the pink button.
  const cameraButton = (
    <ToyButton
      tone="pink"
      accessibilityLabel={S.say.takePhoto}
      disabled={!ready}
      onPress={takePhoto}
      hitSlop={8}
      style={compact ? styles.cameraButtonCompact : styles.cameraButton}
    >
      <Image source={CAMERA_PICTURE} style={compact ? styles.cameraPictureCompact : styles.cameraPicture} accessible={false} />
    </ToyButton>
  );
  const undoButton = (
    <IconButton
      icon="undo"
      tone="orange"
      diameter={TOP_BUTTON}
      compactDiameter={RAIL_BUTTON}
      accessibilityLabel={S.say.undo}
      disabled={!canUndo(state)}
      onPress={() => dispatch({ type: "undo" })}
    />
  );
  const redoButton = (
    <IconButton
      icon="redo"
      tone="purple"
      diameter={TOP_BUTTON}
      compactDiameter={RAIL_BUTTON}
      accessibilityLabel={S.say.redo}
      disabled={!canRedo(state)}
      onPress={() => dispatch({ type: "redo" })}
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
  // The card fills the space beside the palette, top to bottom; the page is centred inside it.
  const canvasCard = (
    <View style={[styles.canvasCard, compact && styles.canvasCardCompact]}>
      {/* The finished picture makes its theme's little move with the confetti (docs/UX.md "Picture moves"). */}
      <PictureMotionView replayable motion={themeMotion(page.themeId)} playKey={confetti} style={styles.moving}>
        <ColoringCanvas
          page={page}
          fills={state.fills}
          strokes={state.strokes}
          enabled={ready}
          brush={brush}
          eraser={tool.tool === "eraser"}
          onRegionTap={onRegionTap}
          onStroke={onStroke}
          zoomable
        />
      </PictureMotionView>
      <CelebrationLayer items={pops} onDone={donePop} />
      <Animated.View
        pointerEvents="none"
        style={[StyleSheet.absoluteFill, styles.flash, flashStyle]}
      />
    </View>
  );
  const sheets = (
    <>
      <ResetSheet
        visible={confirmingReset}
        page={page}
        onCancel={() => setConfirmingReset(false)}
        onConfirm={() => {
          dispatch({ type: "reset" });
          setConfirmingReset(false);
        }}
      />
      {snapping && (
        <SnapshotSheet
          page={page}
          fills={state.fills}
          strokes={state.strokes}
          onClose={closeSnapshot}
        />
      )}
    </>
  );
  const confettiLayer = <ConfettiLayer playKey={confetti} onDone={doneConfetti} />;

  // A phone in landscape (docs/IPHONE.md, "side rails"): the buttons in a column on the left, the picture full height,
  // the phone palette on the right; no title on phone (owner 2026-12-24).
  if (compact) {
    return (
      <Screen scenery="sky" bottomPadding={8} overHomeBar overlay={confettiLayer}>
        <View style={styles.compactBody}>
          <View style={styles.compactRail}>
            {backButton}
            {cameraButton}
            {undoButton}
            {redoButton}
            {resetButton}
          </View>
          {/* The card takes the page's shape, so the whole picture shows (the canvas covers its card). */}
          <FitPage aspect={page.viewBox[2] / page.viewBox[3]} extraHeight={COMPACT_CARD_LIP}>
            {canvasCard}
          </FitPage>
          <PaletteCompact tool={tool} onChange={setTool} />
        </View>
        {sheets}
      </Screen>
    );
  }

  return (
    <Screen
      scenery="sky"
      // A slimmer bottom margin than other screens, so the picture gets the room.
      bottomPadding={8}
      overlay={confettiLayer}
    >
      <View style={styles.topBar}>
        {backButton}
        {/* The picture's name, for a grown-up to read aloud (docs/UX.md: text is never the only cue). */}
        <View style={styles.title}>
          <RainbowTitle title={pageTitle(page)} subtitle={pageSubtitle(page)} />
        </View>
        <View style={styles.topActions}>
          {cameraButton}
          {undoButton}
          {redoButton}
          {resetButton}
        </View>
      </View>
      <View style={styles.body}>
        {canvasCard}
        <Palette tool={tool} onChange={setTool} />
      </View>
      {sheets}
    </Screen>
  );
}

const styles = StyleSheet.create({
  topBar: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    gap: 24,
    marginBottom: 16,
  },
  title: { flex: 1, minWidth: 0 },
  topActions: { flexDirection: "row", gap: 20 },
  cameraButton: { width: TOP_BUTTON, height: TOP_BUTTON + size.lip },
  // A full-colour picture reads best a little bigger than the line icons.
  cameraPicture: { width: TOP_BUTTON * 0.66, height: TOP_BUTTON * 0.66 },
  body: { flex: 1, flexDirection: "row", gap: 12 },
  moving: { flex: 1 },
  canvasCard: {
    flex: 1,
    backgroundColor: colors.bgCard,
    borderRadius: radius.card + 4,
    borderBottomWidth: CARD_LIP,
    borderColor: colors.sand,
    overflow: "hidden",
  },
  flash: { backgroundColor: "#FFFFFF" },
  // Phone (compact) layout: one row, buttons down the left, all RAIL_BUTTON sized.
  compactBody: { flex: 1, flexDirection: "row", gap: 8 },
  // Stacked from the top with the other activities' gap (owner 2026-12-25), not spread down the height.
  compactRail: { alignItems: "center", gap: SIDE_RAIL_GAP, paddingTop: 2 },
  canvasCardCompact: { borderRadius: 22, borderBottomWidth: COMPACT_CARD_LIP },
  cameraButtonCompact: { width: RAIL_BUTTON, height: RAIL_BUTTON + size.lip },
  cameraPictureCompact: { width: RAIL_BUTTON * 0.66, height: RAIL_BUTTON * 0.66 },
});
