import { BlurMask, Group, Path, Rect, rect, Skia, TileMode, type SkPaint, type SkPath } from '@shopify/react-native-skia';
import { memo, useMemo } from 'react';
import type { SharedValue } from 'react-native-reanimated';

import { fillBaseColor } from '@/content/schema/fill';
import type { ColoringPage } from '@/content/schema/page';
import { RUB_WIDTH } from '@/engine/reveal/reveal';
import { Outline } from '@/render/PageArtwork';
import { useSkiaPage } from '@/render/useSkiaPage';

/** A rub: page-unit points flattened as [x0, y0, x1, y1, …]. */
export type Rub = readonly number[];

/**
 * How the hidden picture's lines show on the cover: a faint, blurred shadow (owner 2026-11-28: mostly hidden, in the
 * list and on the page), so the child sees there is something there but not what it is. Blur in page units.
 */
const GHOST_BLUR = 14;
const GHOST_ALPHA = 0.35;
const ghostPaints = new Map<number, SkPaint>();
function ghost(blur: number): SkPaint {
  let paint = ghostPaints.get(blur);
  if (!paint) {
    paint = Skia.Paint();
    paint.setImageFilter(Skia.ImageFilter.MakeBlur(blur, blur, TileMode.Decal, null));
    paint.setAlphaf(GHOST_ALPHA);
    ghostPaints.set(blur, paint);
  }
  return paint;
}

const cache = new WeakMap<Rub, SkPath>();
function rubPath(points: Rub): SkPath {
  const hit = cache.get(points);
  if (hit) return hit;
  const b = Skia.PathBuilder.Make().moveTo(points[0]!, points[1]!);
  if (points.length <= 2) b.lineTo(points[0]!, points[1]!);
  for (let i = 2; i < points.length; i += 2) b.lineTo(points[i]!, points[i + 1]!);
  const path = b.build();
  cache.set(points, path);
  return path;
}

/**
 * The blank page laid over a finished picture, in page units: plain white with a faint blurred shadow of the picture's
 * lines (its outline and its locked ink and eye parts), and soft-edged holes wherever the child has rubbed, through
 * which the picture shows sharp and in colour, as if painted in. Draw it as PageArtwork's `overlay`, or after it with a `frame` (page units) for a cover that runs past the
 * page to the box's edges. `opacity` fades the whole cover away when the picture is finished.
 */
export const RevealCover = memo(function RevealCover({
  page,
  rubs,
  opacity = 1,
  frame,
  blur = GHOST_BLUR,
}: {
  page: ColoringPage;
  rubs: readonly Rub[];
  opacity?: number | SharedValue<number>;
  frame?: { x: number; y: number; width: number; height: number };
  /** Blur of the lines' shadow, page units. A small card needs more, or its shrunken shadow reads as the picture. */
  blur?: number;
}) {
  const skia = useSkiaPage(page);
  const locked = useMemo(() => new Set(page.regions.filter((r) => r.locked).map((r) => r.id)), [page]);
  const [, , w, h] = page.viewBox;
  return (
    <Group opacity={opacity}>
      {/* Its own layer, so the rubs clear only the cover and the picture below shows through. */}
      <Group layer>
        <Rect x={frame?.x ?? 0} y={frame?.y ?? 0} width={frame?.width ?? w} height={frame?.height ?? h} color={page.background} />
        {/* The parts the child never colours (ink lines, eyes), then the lines: blurred and faint, only a hint. */}
        <Group layer={ghost(blur)} clip={rect(0, 0, w, h)}>
          {skia.regions.map((r) =>
            locked.has(r.id) ? <Path key={r.id} path={r.path} fillType={r.fillType} color={fillBaseColor(r.defaultFill)} /> : null,
          )}
          <Outline page={page} skia={skia} />
        </Group>
        {rubs.map((r, i) => (
          <Path
            key={i}
            path={rubPath(r)}
            style="stroke"
            strokeWidth={RUB_WIDTH}
            strokeCap="round"
            strokeJoin="round"
            color="#000000"
            blendMode="clear"
          >
            <BlurMask blur={RUB_WIDTH * 0.12} style="normal" />
          </Path>
        ))}
      </Group>
    </Group>
  );
});
