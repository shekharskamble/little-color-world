import { Canvas, Group } from '@shopify/react-native-skia';
import { useLayoutEffect, useMemo, useRef, useState } from 'react';
import { StyleSheet, View, type LayoutChangeEvent } from 'react-native';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';
import type { SharedValue } from 'react-native-reanimated';

import { S } from '@/i18n';
import type { ColoringPage } from '@/content/schema/page';
import type { FillMap } from '@/engine/coloring/history';
import type { Point } from '@/engine/geometry/path';
import { fitContain, screenToPage, viewRectInPage } from '@/engine/geometry/viewTransform';
import { PageArtwork } from '@/render/PageArtwork';
import { useSkiaPage } from '@/render/useSkiaPage';

import { RevealCover, type Rub } from './RevealCover';

type Props = {
  page: ColoringPage;
  fills: FillMap;
  rubs: readonly Rub[];
  coverOpacity: SharedValue<number>;
  /** A finger moved from `from` (null on touch-down) to `to`, in page units; `at` is the finger in canvas points. */
  onMove: (from: Point | null, to: Point, at: Point) => void;
};

/** The coloured picture under the blank cover; a finger anywhere rubs. */
export function RevealCanvas({ page, fills, rubs, coverOpacity, onMove }: Props) {
  const skia = useSkiaPage(page);
  const [box, setBox] = useState({ w: 0, h: 0 });
  const [, , pw, ph] = page.viewBox;
  const transform = useMemo(() => fitContain(pw, ph, box.w, box.h), [pw, ph, box]);
  // The whole box in page units, a little over: the picture's background colour and the white cover both run to the
  // box's edges, so a page narrower than the screen leaves no white strips at the sides (owner 2026-11-28).
  const frame = useMemo(() => {
    const r = viewRectInPage(transform, box.w, box.h);
    return { x: r.x - 2, y: r.y - 2, width: r.width + 4, height: r.height + 4 };
  }, [transform, box]);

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

  const onLayout = (e: LayoutChangeEvent) => setBox({ w: e.nativeEvent.layout.width, h: e.nativeEvent.layout.height });
  return (
    <GestureDetector gesture={pan}>
      <View style={styles.fill} onLayout={onLayout} accessibilityLabel={S.say.rub}>
        {box.w > 0 && (
          <Canvas style={{ width: box.w, height: box.h }}>
            <PageArtwork page={page} skia={skia} fills={fills} transform={transform} backgroundFrame={frame} />
            <Group transform={[{ translateX: transform.tx }, { translateY: transform.ty }, { scale: transform.scale }]}>
              <RevealCover page={page} rubs={rubs} opacity={coverOpacity} frame={frame} />
            </Group>
          </Canvas>
        )}
      </View>
    </GestureDetector>
  );
}

const styles = StyleSheet.create({ fill: { flex: 1 } });
