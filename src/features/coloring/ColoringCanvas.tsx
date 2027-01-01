import { Canvas } from '@shopify/react-native-skia';
import { useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { StyleSheet, View, type LayoutChangeEvent } from 'react-native';
import { GestureDetector, usePanGesture, usePinchGesture, useSimultaneousGestures, useTapGesture } from 'react-native-gesture-handler';
import Animated, { useAnimatedStyle, useSharedValue } from 'react-native-reanimated';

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
  // While the fingers move, the drawn canvas is only scaled and shifted (cheap, on the UI thread); the new view is drawn
  // sharp when they lift. `k`, `ox`, `oy` map the drawn view to the live one: screen = k · drawn + o.
  const k = useSharedValue(1);
  const ox = useSharedValue(0);
  const oy = useSharedValue(0);
  const liveStyle = useAnimatedStyle(() => ({ transform: [{ translateX: ox.get() }, { translateY: oy.get() }, { scale: k.get() }] }));
  const pinching = useRef({ active: 0, start: fit, focal: { x: 0, y: 0 }, factor: 1, dx: 0, dy: 0 });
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
    if (p.mode === 'slide') beginTwo();
    return p.mode;
  };
  const slideTo = (x: number, y: number) => {
    const p = press.current;
    if (!p) return;
    pinching.current.dx = x - p.x;
    pinching.current.dy = y - p.y;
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

  // Two fingers: a pinch zooms about where they are, a drag moves the zoomed picture. Either may start first.
  const liveView = () => {
    const g = pinching.current;
    return pinchView(g.start, latest.current.fit, g.factor, g.focal, g.dx, g.dy, { w: pw, h: ph }, { w: box.w, h: box.h });
  };
  const showLive = () => {
    const drawn = latest.current.transform;
    const v = liveView();
    const f = v.scale / drawn.scale;
    k.set(f);
    ox.set(v.tx - drawn.tx * f);
    oy.set(v.ty - drawn.ty * f);
  };
  const beginTwo = () => {
    const g = pinching.current;
    if (g.active === 0) Object.assign(g, { start: latest.current.transform, factor: 1, dx: 0, dy: 0, focal: { x: box.w / 2, y: box.h / 2 } });
    g.active += 1;
  };
  const endTwo = () => {
    const g = pinching.current;
    if (g.active === 0) return;
    g.active -= 1;
    if (g.active > 0) return;
    setZoom({ key: latest.current.viewKey, t: liveView() });
    k.set(1);
    ox.set(0);
    oy.set(0);
  };
  const pinch = usePinchGesture({
    enabled: zoomable,
    runOnJS: true,
    onActivate: (e) => {
      beginTwo();
      const g = pinching.current;
      // Where the fingers are, in the view the gesture started from.
      g.focal = { x: e.focalX - g.dx, y: e.focalY - g.dy };
    },
    onUpdate: (e) => {
      pinching.current.factor = e.scale;
      showLive();
    },
    onDeactivate: endTwo,
  });
  const move = usePanGesture({
    enabled: zoomable,
    minPointers: 2,
    minDistance: 8,
    runOnJS: true,
    onActivate: beginTwo,
    onUpdate: (e) => {
      pinching.current.dx = e.translationX;
      pinching.current.dy = e.translationY;
      showLive();
    },
    onDeactivate: endTwo,
  });

  // With the bucket, a one-finger drag slides the zoomed picture straight away (a drag never filled anything). It starts
  // where a tap stops counting as a tap, so one touch never does both.
  const slideOne = usePanGesture({
    enabled: zoomable && !brush && !eraser,
    minDistance: 24,
    maxPointers: 1,
    runOnJS: true,
    onActivate: (e) => {
      if (!latest.current.zoomed || e.numberOfPointers !== 1) return;
      press.current = { x: e.x - e.translationX, y: e.y - e.translationY, held: true, mode: 'slide' };
      beginTwo();
      slideTo(e.x, e.y);
    },
    onUpdate: (e) => slideTo(e.x, e.y),
    onFinalize: () => {
      pressEnded();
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
  // The page canvas is kept as one element, so the live stroke changing does not redraw it.
  const base = useMemo(
    () =>
      box.w > 0 ? (
        <Canvas style={{ width: box.w, height: box.h }}>
          <PageArtwork page={page} skia={skia} fills={fills} strokes={shown} transform={transform} overlay={overlay} />
        </Canvas>
      ) : null,
    [box, page, skia, fills, shown, transform, overlay],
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
