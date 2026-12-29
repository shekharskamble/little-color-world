import { Canvas, Group } from '@shopify/react-native-skia';
import { useMemo, useState } from 'react';
import { View, type LayoutChangeEvent, type StyleProp, type ViewStyle } from 'react-native';

import type { ColoringPage } from '@/content/schema/page';
import type { Point } from '@/engine/geometry/path';
import { fitContainRect } from '@/engine/geometry/viewTransform';
import { PageArtwork } from '@/render/PageArtwork';
import { useSkiaPage } from '@/render/useSkiaPage';

import { DotsLayer } from './DotsLayer';

/** Room round the dots for their numbers, as a share of the dots' larger side. */
const MARGIN = 0.16;

/** Dots on a card, against the game's: smaller, so the card reads as numbers and a picture, not a ring of blobs. */
const DOT_SCALE = 0.55;
/** How strongly the picture's lines show behind the dots on a card: a hint of what it becomes. */
const GHOST = 0.16;

type Props = { dots: readonly Point[]; page: ColoringPage; joined?: number; soft?: boolean; style?: StyleProp<ViewStyle> };

/**
 * A still picture of a Dot to Dot: the dots and numbers fitted to the box, with `joined` of them joined, over a faint
 * ghost of the picture's lines (so each card looks like what it becomes, and the colours stay a surprise).
 */
export function DotsThumbnail({ dots, page, joined = 1, soft = false, style }: Props) {
  const skia = useSkiaPage(page);
  const [box, setBox] = useState({ w: 0, h: 0 });
  const onLayout = (e: LayoutChangeEvent) => setBox({ w: e.nativeEvent.layout.width, h: e.nativeEvent.layout.height });
  const frame = useMemo(() => {
    const xs = dots.map((p) => p.x);
    const ys = dots.map((p) => p.y);
    const m = MARGIN * Math.max(Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys));
    const x = Math.min(...xs) - m;
    const y = Math.min(...ys) - m;
    return { x, y, width: Math.max(...xs) + m - x, height: Math.max(...ys) + m - y };
  }, [dots]);
  const t = fitContainRect(frame, box.w, box.h, 6);
  // Numbers sized for the box, not the page: about an eleventh of the box's height whatever the picture's size.
  const numberSize = box.h > 0 ? box.h / 11 / t.scale : 30;
  return (
    <View style={style} onLayout={onLayout} pointerEvents="none">
      {box.w > 0 && (
        <Canvas style={{ width: box.w, height: box.h }}>
          <Group opacity={GHOST}>
            <PageArtwork page={page} skia={skia} fills={{}} transform={t} />
          </Group>
          <Group transform={[{ translateX: t.tx }, { translateY: t.ty }, { scale: t.scale }]}>
            <DotsLayer dots={dots} joined={joined} numberSize={numberSize} dotScale={DOT_SCALE} soft={soft} />
          </Group>
        </Canvas>
      )}
    </View>
  );
}
