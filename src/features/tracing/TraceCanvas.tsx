import { Canvas, Circle, DashPathEffect, Group, Path, Skia } from '@shopify/react-native-skia';
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { StyleSheet, View, type LayoutChangeEvent } from 'react-native';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';
import { useDerivedValue, useReducedMotion, useSharedValue, withRepeat, withTiming } from 'react-native-reanimated';

import { S, traceTitle } from '@/i18n';
import type { ColoringPage } from '@/content/schema/page';
import type { TraceItem } from '@/content/schema/trace';
import type { FillMap } from '@/engine/coloring/history';
import type { Point } from '@/engine/geometry/path';
import { fitContain, screenToPage } from '@/engine/geometry/viewTransform';
import type { TraceState } from '@/engine/tracing/trace';
import { directionAt, pointAt, type Track } from '@/engine/tracing/track';
import { PageArtwork } from '@/render/PageArtwork';
import { useSkiaPage } from '@/render/useSkiaPage';

import { TraceInk } from './TraceInk';

/** Look of the lead dot and the worksheet lines, in page units. */
const START_DOT = 34;
/** The lead dot round a picture's outline: smaller, to match its finer line. */
const START_DOT_PICTURE = 22;
const FADE_MS = 900;
const GUIDE_COLOR = '#D9CFE6';
const GUIDE_WIDTH = 4;
const START_COLOR = '#3DBE6B';

const NO_FILLS: FillMap = {};

type Props = {
  item: TraceItem;
  page: ColoringPage;
  tracks: readonly Track[];
  state: TraceState;
  /** A finger moved from `from` (null on touch-down) to `to`, in page units; `at` is the finger in canvas points. */
  onMove: (from: Point | null, to: Point, at: Point) => void;
  /** Finished: a picture's drawing shows in full instead of faintly. */
  done?: boolean;
  /** The picture's colours shown so far (they fill in part by part once the outline is traced). */
  fills?: FillMap;
};

/**
 * How strongly a picture shows while its outline is being traced: enough to see what it is, faint enough that the dotted
 * path round it stands out (owner 2026-12-28: the guide got lost in the drawing at 0.3).
 */
const PICTURE_GHOST = 0.2;

/**
 * The letter as a pale chunky shape (or a picture, faint until its outline is traced), a dotted line along each stroke
 * still to trace, crayon ink along what is traced, and a pulsing dot with an arrow leading the way along the stroke
 * being traced.
 */
export function TraceCanvas({ item, page, tracks, state, onMove, done = false, fills = NO_FILLS }: Props) {
  const skia = useSkiaPage(page);
  const guides = useMemo(
    () => item.guides.map((g) => ({ dashed: g.dashed, path: Skia.Path.MakeFromSVGString(`M40 ${g.y} H${page.viewBox[2] - 40}`)! })),
    [item, page],
  );
  const [box, setBox] = useState({ w: 0, h: 0 });
  const [, , pw, ph] = page.viewBox;
  const transform = useMemo(() => fitContain(pw, ph, box.w, box.h), [pw, ph, box]);

  const latest = useRef({ transform, onMove });
  useLayoutEffect(() => {
    latest.current = { transform, onMove };
  });
  const last = useRef<Point | null>(null);
  const pan = usePanGesture({
    minDistance: 0,
    maxPointers: 1,
    runOnJS: true,
    onBegin: (e) => {
      if (e.numberOfPointers !== 1) return;
      last.current = screenToPage(latest.current.transform, { x: e.x, y: e.y });
      latest.current.onMove(null, last.current, { x: e.x, y: e.y });
    },
    onUpdate: (e) => {
      if (!last.current) return;
      const p = screenToPage(latest.current.transform, { x: e.x, y: e.y });
      latest.current.onMove(last.current, p, { x: e.x, y: e.y });
      last.current = p;
    },
    onFinalize: () => {
      last.current = null;
    },
  });

  // A picture is faint while its outline is traced, and fades in fully when it is done.
  const isPicture = item.set === 'pictures';
  const picture = useSharedValue(isPicture && !done ? PICTURE_GHOST : 1);
  const still = useReducedMotion();
  useEffect(() => {
    picture.set(withTiming(isPicture && !done ? PICTURE_GHOST : 1, { duration: still ? 0 : FADE_MS }));
  }, [done, isPicture, picture, still]);

  const onLayout = (e: LayoutChangeEvent) => setBox({ w: e.nativeEvent.layout.width, h: e.nativeEvent.layout.height });
  const current = tracks[state.stroke];

  return (
    <GestureDetector gesture={pan}>
      <View style={styles.fill} onLayout={onLayout} accessibilityLabel={S.say.trace(traceTitle(item))}>
        {box.w > 0 && (
          <Canvas style={{ width: box.w, height: box.h }}>
            <Group opacity={picture}>
              <PageArtwork
                page={page}
                skia={skia}
                fills={fills}
                transform={transform}
                // Worksheet lines run behind the letter, as on paper.
                underlay={guides.map((g, i) => (
                  <Path key={i} path={g.path} style="stroke" strokeWidth={GUIDE_WIDTH} strokeCap="round" color={GUIDE_COLOR}>
                    {g.dashed && <DashPathEffect intervals={[24, 18]} />}
                  </Path>
                ))}
              />
            </Group>
            <Group transform={[{ translateX: transform.tx }, { translateY: transform.ty }, { scale: transform.scale }]}>
              <TraceInk item={item} state={state} dots />
              {current && <LeadDot track={current} progress={state.progress} size={item.set === 'pictures' ? START_DOT_PICTURE : START_DOT} />}
            </Group>
          </Canvas>
        )}
      </View>
    </GestureDetector>
  );
}

/**
 * A gently pulsing green dot with a white arrow pointing the way: at the start of the stroke to trace next, then at the
 * end of the ink, leading the finger along.
 */
function LeadDot({ track, progress, size }: { track: Track; progress: number; size: number }) {
  const k = size / START_DOT;
  const at = pointAt(track, progress);
  const dir = directionAt(track, progress);
  const arrow = useMemo(() => {
    // A shaft with an arrowhead: a lone triangle reads as a "play" sign at some angles.
    const tip = { x: at.x + dir.x * 20 * k, y: at.y + dir.y * 20 * k };
    const tail = { x: at.x - dir.x * 20 * k, y: at.y - dir.y * 20 * k };
    const head = { x: tip.x - dir.x * 14 * k, y: tip.y - dir.y * 14 * k };
    const side = { x: -dir.y * 13 * k, y: dir.x * 13 * k };
    return Skia.Path.MakeFromSVGString(
      `M${tail.x} ${tail.y} L${tip.x} ${tip.y} M${head.x + side.x} ${head.y + side.y} L${tip.x} ${tip.y} L${head.x - side.x} ${head.y - side.y}`,
    )!;
  }, [at.x, at.y, dir.x, dir.y, k]);
  const still = useReducedMotion();
  const pulse = useSharedValue(0);
  useEffect(() => {
    if (!still) pulse.set(withRepeat(withTiming(1, { duration: 700 }), -1, true));
  }, [pulse, still]);
  const halo = useDerivedValue(() => size + (10 + pulse.get() * 12) * k);
  return (
    <Group>
      <Circle cx={at.x} cy={at.y} r={halo} color={START_COLOR} opacity={0.3} />
      <Circle cx={at.x} cy={at.y} r={size} color={START_COLOR} />
      <Path path={arrow} style="stroke" strokeWidth={8 * k} strokeCap="round" strokeJoin="round" color="#FFFFFF" />
    </Group>
  );
}

const styles = StyleSheet.create({ fill: { flex: 1 } });
