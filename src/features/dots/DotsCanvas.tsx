import { Canvas, Group } from '@shopify/react-native-skia';
import { useLayoutEffect, useMemo, useRef, useState } from 'react';
import { StyleSheet, View, type LayoutChangeEvent } from 'react-native';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';
import { useDerivedValue, type SharedValue } from 'react-native-reanimated';

import { S } from '@/i18n';
import type { ColoringPage } from '@/content/schema/page';
import type { FillMap } from '@/engine/coloring/history';
import type { Point } from '@/engine/geometry/path';
import { fitContainRect, screenToPage } from '@/engine/geometry/viewTransform';
import { PageArtwork } from '@/render/PageArtwork';
import { useSkiaPage } from '@/render/useSkiaPage';

import { DotsLayer } from './DotsLayer';

/** Page units of room round the page. */
const MARGIN = 50;

type Props = {
  page: ColoringPage;
  dots: readonly Point[];
  joined: number;
  /** The finished picture's colours, faded in by `shown` (0..1) as the dots fade out. */
  fills: FillMap;
  shown: SharedValue<number>;
  /** A finger moved from `from` (null on touch-down) to `to`, in page units; `at` is the finger in canvas points. */
  onMove: (from: Point | null, to: Point, at: Point) => void;
};

/** White paper with the dots; touching anywhere draws from the last joined dot. */
export function DotsCanvas({ page, dots, joined, fills, shown, onMove }: Props) {
  const skia = useSkiaPage(page);
  const [box, setBox] = useState({ w: 0, h: 0 });
  const [finger, setFinger] = useState<Point | null>(null);
  const [, , pw, ph] = page.viewBox;
  // A margin round the page, so numbers beside dots at its very edge still show.
  const transform = useMemo(() => fitContainRect({ x: -MARGIN, y: -MARGIN, width: pw + MARGIN * 2, height: ph + MARGIN * 2 }, box.w, box.h), [pw, ph, box]);
  const dotsOpacity = useDerivedValue(() => 1 - shown.get());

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
      setFinger(last.current);
      latest.current.onMove(null, last.current, { x: e.x, y: e.y });
    },
    onUpdate: (e) => {
      if (!last.current) return;
      const p = screenToPage(latest.current.transform, { x: e.x, y: e.y });
      setFinger(p);
      latest.current.onMove(last.current, p, { x: e.x, y: e.y });
      last.current = p;
    },
    onFinalize: () => {
      last.current = null;
      setFinger(null);
    },
  });

  const onLayout = (e: LayoutChangeEvent) => setBox({ w: e.nativeEvent.layout.width, h: e.nativeEvent.layout.height });
  return (
    <GestureDetector gesture={pan}>
      <View style={styles.fill} onLayout={onLayout} accessibilityLabel={S.say.joinDots}>
        {box.w > 0 && (
          <Canvas style={{ width: box.w, height: box.h }}>
            <Group opacity={shown}>
              <PageArtwork page={page} skia={skia} fills={fills} transform={transform} />
            </Group>
            <Group opacity={dotsOpacity} transform={[{ translateX: transform.tx }, { translateY: transform.ty }, { scale: transform.scale }]}>
              <DotsLayer dots={dots} joined={joined} finger={finger} lead />
            </Group>
          </Canvas>
        )}
      </View>
    </GestureDetector>
  );
}

const styles = StyleSheet.create({ fill: { flex: 1 } });
