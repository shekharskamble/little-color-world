import { Canvas } from '@shopify/react-native-skia';
import { useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { StyleSheet, View, type LayoutChangeEvent } from 'react-native';
import { GestureDetector, usePanGesture, usePinchGesture, useSimultaneousGestures, useTapGesture } from 'react-native-gesture-handler';
import Animated, { useAnimatedStyle, useSharedValue } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { S, pageTitle } from '@/i18n';
import type { ColoringPage } from '@/content/schema/page';
import type { FillMap, PenId, Stroke } from '@/engine/coloring/history';
import { hitTest, prepareRegions } from '@/engine/coloring/hitTest';
import { fitCover, isZoomed, pinchView, screenToPage, type ViewTransform } from '@/engine/geometry/viewTransform';
import { LiveStrokeLayer, PageArtwork } from '@/render/PageArtwork';
import { useSkiaPage } from '@/render/useSkiaPage';
import { IconButton } from '@/ui/IconButton';

/** Extra forgiveness, in screen points, beyond half the outline width. */
const TAP_SLOP_PT = 10;
/** A brush point is recorded once the finger has moved this far (page units): smooth lines, small saves. */
const MIN_STEP = 3;
/**
 * Zoomed in, one finger slides the picture (owner 2027-01-01: "when the finger is pressed and then moved the drawing
 * should be moved"). With the bucket any drag slides; with the brush, pencil or eraser the finger first stays still for
 * HOLD_MS, so a quick drag still paints.
 */
const HOLD_MS = 400;
/** How far (points) a finger may wander while it is still a press, not yet a drag. */
const HOLD_SLOP = 8;

/** The brush in use: colour, thickness in page units and pen. */
export type Brush = { color: string; width: number; pen?: PenId };

type Props = {
  page: ColoringPage;
  fills: FillMap;
  strokes: readonly Stroke[];
  enabled: boolean;
  /** When set, dragging paints with it; otherwise a tap fills a region. */
  brush: Brush | null;
  /**
   * The eraser: any touch, a tap or a rub, clears the part it lands on (onRegionTap). One rule for toddlers: a 5-year-old
   * could not tell when a tap cleared a part and a drag rubbed out paint (owner test, 2026-11-03).
   */
  eraser: boolean;
  /** `at` is the tap in the canvas's own points, for effects drawn over it. */
  onRegionTap: (regionId: string, at: { x: number; y: number }) => void;
  /** `at` is where the finger lifted, in the canvas's own points. */
  onStroke: (stroke: Stroke, at: { x: number; y: number }) => void;
  /** Drawn in page units above the outline (Color by Number's numbers). */
  overlay?: ReactNode;
  /**
   * Turns the finger's path into what is drawn, both while dragging and when saved (Free Drawing's shapes: press where
   * the shape goes, drag to size it). Left out, the path itself is the stroke.
   */
  shapeStroke?: (finger: Stroke, lifted: boolean) => Stroke;
  /**
   * Two fingers pinch to zoom (up to MAX_ZOOM) and move the zoomed picture; one finger always paints (owner decision
   * 2027-01-01, parents asked). A "whole picture" button shows while zoomed in. Left out for Free Drawing's paper.
   */
  zoomable?: boolean;
};

const round = (v: number) => Math.round(v * 10) / 10;

export function ColoringCanvas({ page, fills, strokes, enabled, brush, eraser, onRegionTap, onStroke, overlay, shapeStroke, zoomable = false }: Props) {
  const skia = useSkiaPage(page);
  const regions = useMemo(() => prepareRegions(page), [page]);
  const maxStroke = useMemo(() => Math.max(0, ...page.outline.map((o) => o.strokeWidth)), [page]);
  const [box, setBox] = useState({ w: 0, h: 0 });
  const [, , pw, ph] = page.viewBox;
  // The card is as tall as the palette, so its shape rarely matches the page. The page covers it edge to edge (no
  // white bands around a coloured background); only a sliver of the page's empty margin is cropped. Taps use the same
  // transform, so they always land on what the child sees.
  const fit = useMemo(() => fitCover(pw, ph, box.w, box.h), [pw, ph, box]);
  // The zoomed view belongs to one page at one size: a new picture, or the card changing size, opens at the whole picture.
  const viewKey = `${page.id}:${box.w}x${box.h}`;
  const [zoom, setZoom] = useState<{ key: string; t: ViewTransform } | null>(null);
  const transform = zoomable && zoom?.key === viewKey ? zoom.t : fit;
  const zoomed = isZoomed(transform, fit);
  // While the fingers move, the drawn canvas is only scaled and shifted on the UI thread, so it follows the fingers
  // even when JavaScript is busy (owner 2027-01-01, build 24: sliding was jerky); the new view is drawn sharp when they
  // lift. `sLive` is the view the child sees, `sDrawn` the one the canvas has drawn; the canvas is moved from one to the
  // other. After a lift `sLive` keeps the new view until the canvas has drawn it, so the picture never jumps back.
  const sDrawn = useSharedValue<ViewTransform>(transform);
  const sLive = useSharedValue<ViewTransform>(transform);
  const sGeom = useSharedValue({ fit, page: { w: pw, h: ph }, view: { w: box.w, h: box.h } });
  const sActive = useSharedValue(0);
  const sStart = useSharedValue<ViewTransform>(transform);
  const sFocal = useSharedValue({ x: 0, y: 0 });
  const sFactor = useSharedValue(1);
  const sDx = useSharedValue(0);
  const sDy = useSharedValue(0);
  /** Where a drag's movement is counted from (its movement when it started moving the picture), so it never jumps. */
  const sFrom = useSharedValue({ x: 0, y: 0 });
  const sSliding = useSharedValue(false);
  useLayoutEffect(() => {
    sDrawn.set(transform);
    sGeom.set({ fit, page: { w: pw, h: ph }, view: { w: box.w, h: box.h } });
    if (sActive.get() === 0) sLive.set(transform);
  }, [transform, fit, pw, ph, box, sDrawn, sGeom, sActive, sLive]);
  const liveStyle = useAnimatedStyle(() => {
    const d = sDrawn.get();
    const l = sLive.get();
    const f = l.scale / d.scale;
    return { transform: [{ translateX: l.tx - d.tx * f }, { translateY: l.ty - d.ty * f }, { scale: f }] };
  });
  /** The stroke being drawn right now, shown live and saved when the finger lifts. */
  const [live, setLive] = useState<Stroke | null>(null);
  const drawing = useRef<Stroke | null>(null);
  /**
   * A finished stroke kept on the live layer until the page canvas has drawn it, so lifting the finger never shows a
   * frame with neither (owner 2026-12-28: the shape flickered on lift). Pages with an outline do not use it.
   */
  const [held, setHeld] = useState<Stroke | null>(null);
  /** The part an eraser touch landed on, cleared when the finger lifts. */
  const erasing = useRef<string | null>(null);
  /** Last finger position in canvas points, for the effect shown when a stroke ends. */
  const fingerAt = useRef({ x: 0, y: 0 });

  // Gesture callbacks read the latest values through a ref.
  // Free Drawing's paper draws the stroke under the finger on a canvas of its own above the page, so a touch redraws one
  // stroke, not all of them (LiveStrokeLayer). Every other page keeps it in the page, under the outline.
  // Only Free Drawing's paper: no outline and no locked parts. A finished drawing being coloured has its lines as a locked
  // part that must stay above the paint, so it keeps the stroke in the page like any picture.
  const liveLayer = page.outline.length === 0 && !page.regions.some((r) => r.locked);
  const latest = useRef({ transform, fit, viewKey, zoomed, enabled, brush, onRegionTap, onStroke, shapeStroke, liveLayer });
  useLayoutEffect(() => {
    latest.current = { transform, fit, viewKey, zoomed, enabled, brush, onRegionTap, onStroke, shapeStroke, liveLayer };
  });
  // The held stroke goes a frame after the page's strokes change (it has been saved and drawn there), or after a moment
  // if the stroke was not kept.
  useEffect(() => {
    if (!held) return;
    const frame = requestAnimationFrame(() => setHeld(null));
    return () => cancelAnimationFrame(frame);
  }, [strokes, held]);

  /**
   * Where the "whole picture" button is, in the canvas's points. The picture's gestures see touches on the button too,
   * so they check it themselves: a touch there shows the whole picture and never paints (owner test 2027-01-01).
   */
  const wholeBox = useRef<{ x: number; y: number; w: number; h: number } | null>(null);
  const onWhole = (x: number, y: number) => {
    const b = wholeBox.current;
    const slop = 8;
    return latest.current.zoomed && !!b && x >= b.x - slop && x <= b.x + b.w + slop && y >= b.y - slop && y <= b.y + b.h + slop;
  };
  /** A touch that began on the button: it shows the whole picture when the finger lifts. */
  const wholePending = useRef(false);

  const regionAt = (x: number, y: number) => {
    const t = latest.current.transform;
    const tolerance = maxStroke / 2 + TAP_SLOP_PT / t.scale;
    return hitTest(regions, screenToPage(t, { x, y }), tolerance);
  };

  /** A one-finger touch: where and when it went down, and what it turned into. */
  const press = useRef<{ x: number; y: number; held: boolean; mode: 'wait' | 'paint' | 'slide' } | null>(null);
  const holdTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  /** A new one-finger press; after HOLD_MS still, it counts as held. */
  const pressStart = (x: number, y: number) => {
    const p: NonNullable<typeof press.current> = { x, y, held: false, mode: 'wait' };
    press.current = p;
    if (holdTimer.current) clearTimeout(holdTimer.current);
    holdTimer.current = setTimeout(() => {
      p.held = true;
    }, HOLD_MS);
  };
  /** Decides, once the finger has moved, whether a press paints or slides the zoomed picture. */
  const pressMoved = (x: number, y: number): 'wait' | 'paint' | 'slide' => {
    const p = press.current;
    if (!p) return 'paint';
    if (p.mode !== 'wait') return p.mode;
    if (Math.hypot(x - p.x, y - p.y) < HOLD_SLOP) return 'wait';
    p.mode = latest.current.zoomed && p.held ? 'slide' : 'paint';
    if (p.mode === 'slide') {
      // The slide is counted from here, so the picture does not jump by the distance already moved.
      p.x = x;
      p.y = y;
      beginTwo();
    }
    return p.mode;
  };
  const slideTo = (x: number, y: number) => {
    const p = press.current;
    if (!p) return;
    sDx.set(x - p.x);
    sDy.set(y - p.y);
    showLive();
  };
  /** Ends a press; true if it had been sliding the picture. */
  const pressEnded = () => {
    const slid = press.current?.mode === 'slide';
    press.current = null;
    if (holdTimer.current) clearTimeout(holdTimer.current);
    holdTimer.current = null;
    if (slid) endTwo();
    return slid;
  };

  const tap = useTapGesture({
    maxDistance: 24,
    runOnJS: true,
    onActivate: (e) => {
      const { enabled: on, onRegionTap: cb } = latest.current;
      if (!on || e.numberOfPointers !== 1) return; // ignore palms / multi-finger touches
      if (onWhole(e.x, e.y)) return setZoom(null);
      const id = regionAt(e.x, e.y);
      if (id) cb(id, { x: e.x, y: e.y });
    },
  });

  const pan = usePanGesture({
    minDistance: 0,
    maxPointers: 1, // a second finger (or a palm) cancels the stroke
    runOnJS: true,
    onBegin: (e) => {
      const { enabled: on, brush: b, transform: t } = latest.current;
      wholePending.current = onWhole(e.x, e.y);
      if (wholePending.current) return;
      if (!on || !b || e.numberOfPointers !== 1) return;
      pressStart(e.x, e.y);
      // The stroke belongs to the region it starts in and stays inside it.
      const regionId = regionAt(e.x, e.y);
      if (!regionId) return;
      const p = screenToPage(t, { x: e.x, y: e.y });
      fingerAt.current = { x: e.x, y: e.y };
      // A marker stroke has no `pen`, so it saves exactly as strokes did before pens existed.
      const pen = b.pen && b.pen !== 'marker' ? { pen: b.pen } : null;
      drawing.current = { regionId, color: b.color, width: b.width, points: [round(p.x), round(p.y)], ...pen };
      // Zoomed in, the stroke shows once the finger moves: a press held still may become a slide instead.
      if (!latest.current.zoomed) setLive(drawing.current);
    },
    onUpdate: (e) => {
      const mode = pressMoved(e.x, e.y);
      if (mode === 'slide') {
        if (drawing.current) {
          drawing.current = null;
          setLive(null);
        }
        return slideTo(e.x, e.y);
      }
      const d = drawing.current;
      if (!d || mode === 'wait') return;
      fingerAt.current = { x: e.x, y: e.y };
      const p = screenToPage(latest.current.transform, { x: e.x, y: e.y });
      const n = d.points.length;
      if (Math.hypot(p.x - d.points[n - 2]!, p.y - d.points[n - 1]!) < MIN_STEP) return;
      drawing.current = { ...d, points: [...d.points, round(p.x), round(p.y)] };
      setLive(drawing.current);
    },
    onFinalize: (e) => {
      if (wholePending.current) {
        wholePending.current = false;
        if (!e.canceled) setZoom(null);
        return;
      }
      if (pressEnded()) return;
      const d = drawing.current;
      drawing.current = null;
      setLive(null);
      if (!d || e.canceled) return;
      const shape = latest.current.shapeStroke;
      const done = shape ? shape(d, true) : d;
      if (latest.current.liveLayer) setHeld(done);
      latest.current.onStroke(done, fingerAt.current);
    },
  });

  // Pinch, two-finger move and the bucket's slide run on the UI thread (worklets); the brush and eraser decide on the JS
  // thread whether a press paints or slides, and then move the same shared values.
  // Two fingers: a pinch zooms about where they are, a drag moves the zoomed picture. Either may start first.
  const commitView = (t: ViewTransform) => setZoom({ key: latest.current.viewKey, t });
  const showLive = () => {
    'worklet';
    const g = sGeom.get();
    sLive.set(pinchView(sStart.get(), g.fit, sFactor.get(), sFocal.get(), sDx.get(), sDy.get(), g.page, g.view));
  };
  const beginTwo = () => {
    'worklet';
    if (sActive.get() === 0) {
      sStart.set(sLive.get());
      sFactor.set(1);
      sDx.set(0);
      sDy.set(0);
      const v = sGeom.get().view;
      sFocal.set({ x: v.w / 2, y: v.h / 2 });
    }
    sActive.set(sActive.get() + 1);
  };
  /** One finger set lifted; when the last has, returns the view to draw. */
  const endTwoView = (): ViewTransform | null => {
    'worklet';
    const n = sActive.get();
    if (n === 0) return null;
    sActive.set(n - 1);
    return n === 1 ? sLive.get() : null;
  };
  const endTwoUI = () => {
    'worklet';
    const v = endTwoView();
    if (v) scheduleOnRN(commitView, v);
  };
  const endTwo = () => {
    const v = endTwoView();
    if (v) commitView(v);
  };
  const pinch = usePinchGesture({
    enabled: zoomable,
    onActivate: (e) => {
      'worklet';
      beginTwo();
      // Where the fingers are, in the view the gesture started from.
      sFocal.set({ x: e.focalX - sDx.get(), y: e.focalY - sDy.get() });
    },
    onUpdate: (e) => {
      'worklet';
      sFactor.set(e.scale);
      showLive();
    },
    onDeactivate: endTwoUI,
  });
  const sMoveFrom = useSharedValue({ x: 0, y: 0 });
  const move = usePanGesture({
    enabled: zoomable,
    minPointers: 2,
    minDistance: 8,
    onActivate: (e) => {
      'worklet';
      beginTwo();
      sMoveFrom.set({ x: e.translationX - sDx.get(), y: e.translationY - sDy.get() });
    },
    onUpdate: (e) => {
      'worklet';
      const from = sMoveFrom.get();
      sDx.set(e.translationX - from.x);
      sDy.set(e.translationY - from.y);
      showLive();
    },
    onDeactivate: endTwoUI,
  });

  // With the bucket, a one-finger drag slides the zoomed picture straight away (a drag never filled anything). It starts
  // where a tap stops counting as a tap, so one touch never does both.
  const slideOne = usePanGesture({
    enabled: zoomable && !brush && !eraser,
    minDistance: 24,
    maxPointers: 1,
    onActivate: (e) => {
      'worklet';
      if (e.numberOfPointers !== 1 || !isZoomed(sLive.get(), sGeom.get().fit)) return;
      beginTwo();
      sSliding.set(true);
      // Counted from here, so the picture starts moving smoothly instead of jumping the 24 points already moved.
      sFrom.set({ x: e.translationX, y: e.translationY });
    },
    onUpdate: (e) => {
      'worklet';
      if (!sSliding.get()) return;
      const from = sFrom.get();
      sDx.set(e.translationX - from.x);
      sDy.set(e.translationY - from.y);
      showLive();
    },
    onFinalize: () => {
      'worklet';
      if (!sSliding.get()) return;
      sSliding.set(false);
      endTwoUI();
    },
  });

  // The eraser clears the part the finger lands on, whether it taps or rubs, and only that part (owner report
  // 2026-11-03: a rub must never spill into the next part). It acts when the finger lifts, like a bucket tap. It reads
  // raw touches, so a still tap and a rub are handled the same way.
  const wipe = usePanGesture({
    minDistance: 0,
    runOnJS: true,
    onTouchesDown: (e) => {
      const t = e.allTouches[0];
      wholePending.current = e.numberOfTouches === 1 && !!t && onWhole(t.x, t.y);
      if (wholePending.current) {
        erasing.current = null;
        return;
      }
      // A second finger (or a palm) cancels the touch, as it does for the brush.
      erasing.current = latest.current.enabled && e.numberOfTouches === 1 && t ? regionAt(t.x, t.y) : null;
      if (e.numberOfTouches !== 1) pressEnded();
      else if (t) pressStart(t.x, t.y);
      if (t) fingerAt.current = { x: t.x, y: t.y };
    },
    onTouchesMove: (e) => {
      const t = e.allTouches[0];
      if (!t || !press.current) return;
      if (pressMoved(t.x, t.y) === 'slide') {
        erasing.current = null;
        slideTo(t.x, t.y);
      }
    },
    onTouchesUp: () => {
      if (wholePending.current) {
        wholePending.current = false;
        setZoom(null);
        return;
      }
      if (pressEnded()) return;
      const id = erasing.current;
      erasing.current = null;
      if (id) latest.current.onRegionTap(id, fingerAt.current);
    },
    onTouchesCancel: () => {
      erasing.current = null;
      wholePending.current = false;
      pressEnded();
    },
  });

  const onLayout = (e: LayoutChangeEvent) => setBox({ w: e.nativeEvent.layout.width, h: e.nativeEvent.layout.height });
  const liveShape = live && shapeStroke ? shapeStroke(live, false) : live;
  const onTop = liveShape ?? held;
  const shown = useMemo(() => (liveShape && !liveLayer ? [...strokes, liveShape] : strokes), [strokes, liveShape, liveLayer]);
  // Zoomed in, the page canvas reaches a quarter of the card past each edge, so a slide or a pinch out shows picture at
  // the edges straight away instead of empty card until the finger lifts. Only when zoomed: it costs memory.
  const margin = zoomable && zoomed ? Math.round(Math.max(box.w, box.h) / 4) : 0;
  // The page canvas is kept as one element, so the live stroke changing does not redraw it.
  const base = useMemo(
    () =>
      box.w > 0 ? (
        <Canvas style={{ position: 'absolute', left: -margin, top: -margin, width: box.w + margin * 2, height: box.h + margin * 2 }}>
          <PageArtwork
            page={page}
            skia={skia}
            fills={fills}
            strokes={shown}
            transform={{ scale: transform.scale, tx: transform.tx + margin, ty: transform.ty + margin }}
            overlay={overlay}
          />
        </Canvas>
      ) : null,
    [box, margin, page, skia, fills, shown, transform, overlay],
  );

  const canvas = (
    <View style={styles.fill} onLayout={onLayout} accessibilityLabel={S.say.coloringPage(pageTitle(page))}>
      <Animated.View style={[StyleSheet.absoluteFill, styles.live, liveStyle]}>
        {base}
        {/* Always there on such a page, so a touch never waits for a new canvas to be made. */}
        {liveLayer && box.w > 0 && (
          <Canvas style={[StyleSheet.absoluteFill, { width: box.w, height: box.h }]} pointerEvents="none">
            {onTop && <LiveStrokeLayer page={page} skia={skia} stroke={onTop} transform={transform} />}
          </Canvas>
        )}
      </Animated.View>
    </View>
  );
  // The brush and pencil paint with a drag, the eraser clears with any touch, and the bucket fills with a tap.
  const paint = eraser ? wipe : brush ? pan : tap;
  const gesture = useSimultaneousGestures(paint, pinch, move, slideOne);
  return (
    <View style={styles.fill}>
      <GestureDetector gesture={gesture}>{canvas}</GestureDetector>
      {zoomable && zoomed && (
        <View
          style={styles.whole}
          onLayout={(e) => {
            const { x, y, width, height } = e.nativeEvent.layout;
            wholeBox.current = { x, y, w: width, h: height };
          }}
        >
          {/* Its own press still works for VoiceOver and wherever the button gets the touch first. */}
          <IconButton icon="wholePicture" tone="purple" diameter={72} compactDiameter={52} accessibilityLabel={S.say.wholePicture} onPress={() => setZoom(null)} />
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1, overflow: 'hidden' },
  live: { transformOrigin: 'top left' },
  // Bottom left of the picture, away from the tools on the right.
  whole: { position: 'absolute', left: 14, bottom: 14 },
});
