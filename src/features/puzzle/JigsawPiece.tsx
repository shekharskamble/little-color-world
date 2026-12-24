import { Canvas, DashPathEffect, Group, Path, Rect, Shadow, Skia } from '@shopify/react-native-skia';
import { useMemo } from 'react';

import { fillBaseColor } from '@/content/schema/fill';
import type { FillMap } from '@/engine/coloring/history';
import { fitContain, fitContainRect, viewRectInPage, type ViewTransform } from '@/engine/geometry/viewTransform';
import { KNOB_ROOM, pieceSides, piecePath, type JigsawEdges } from '@/engine/games/jigsaw';
import type { ColouredPicture } from '@/features/games/pictures';
import { PageArtwork } from '@/render/PageArtwork';
import { useSkiaPage, type SkiaPage } from '@/render/useSkiaPage';

/**
 * Jigsaw-shaped puzzle pieces (owner 2026-12-24, iPad and iPhone; shapes in src/engine/games/jigsaw.ts). Every piece
 * draws the whole board-sized picture, shifted to its cell and clipped to its outline, so the pieces meet exactly.
 */

/** The picture fitted to the board the way the board's own picture is (PictureView: its drawing, background colour all round). */
export type BoardArt = {
  skia: SkiaPage;
  fills: FillMap;
  transform: ViewTransform;
  backdrop: string | undefined;
  backgroundFrame: { x: number; y: number; width: number; height: number } | undefined;
};

export function useBoardArt(picture: ColouredPicture, boardW: number, boardH: number): BoardArt {
  const skia = useSkiaPage(picture.page);
  const fills = picture.fills;
  const [, , pw, ph] = picture.page.viewBox;
  const content = useMemo(() => {
    let b: { x0: number; y0: number; x1: number; y1: number } | null = null;
    for (const p of [...skia.regions.filter((r) => r.id !== 'background').map((r) => r.path), ...skia.outline.map((o) => o.path)]) {
      const r = p.computeTightBounds();
      if (r.width <= 0 || r.height <= 0) continue;
      b = b
        ? { x0: Math.min(b.x0, r.x), y0: Math.min(b.y0, r.y), x1: Math.max(b.x1, r.x + r.width), y1: Math.max(b.y1, r.y + r.height) }
        : { x0: r.x, y0: r.y, x1: r.x + r.width, y1: r.y + r.height };
    }
    return b && { x: b.x0, y: b.y0, width: b.x1 - b.x0, height: b.y1 - b.y0 };
  }, [skia]);
  const transform = content ? fitContainRect(content, boardW, boardH, 6) : fitContain(pw, ph, boardW, boardH);
  const backdrop = fills.background ? fillBaseColor(fills.background) : undefined;
  const view = boardW > 0 ? viewRectInPage(transform, boardW, boardH) : undefined;
  const pad = 1 / transform.scale;
  const backgroundFrame =
    backdrop !== undefined && view ? { x: view.x - pad, y: view.y - pad, width: view.width + pad * 2, height: view.height + pad * 2 } : undefined;
  return { skia, fills, transform, backdrop, backgroundFrame };
}

/**
 * One piece, drawn in a box bigger than its cell by the knob room on every side; position it at the cell's top left
 * (it reaches out by `room` itself). Loose pieces get a white edge and a soft shadow; placed ones a faint seam.
 */
export function JigsawPiece({
  picture,
  art,
  edges,
  rows,
  cols,
  index,
  width: w,
  height: h,
  loose,
}: {
  picture: ColouredPicture;
  art: BoardArt;
  edges: JigsawEdges;
  rows: number;
  cols: number;
  index: number;
  width: number;
  height: number;
  loose: boolean;
}) {
  const r = Math.floor(index / cols);
  const c = index % cols;
  const room = KNOB_ROOM * Math.min(w, h);
  const outline = useMemo(() => Skia.Path.MakeFromSVGString(piecePath(pieceSides(edges, rows, cols, r, c), w, h)), [edges, rows, cols, r, c, w, h]);
  if (!outline || w <= 0) return null;
  return (
    <Canvas style={{ position: 'absolute', left: -room, top: -room, width: w + room * 2, height: h + room * 2 }} pointerEvents="none">
      {loose && (
        <Path path={outline} color="#FFFFFF">
          <Shadow dx={0} dy={3} blur={5} color="rgba(42,39,51,0.28)" />
        </Path>
      )}
      <Group clip={outline}>
        <Rect x={0} y={0} width={w + room * 2} height={h + room * 2} color={art.backdrop ?? '#FFFFFF'} />
        <Group transform={[{ translateX: room - c * w }, { translateY: room - r * h }]}>
          <PageArtwork page={picture.page} skia={art.skia} fills={art.fills} transform={art.transform} backgroundFrame={art.backgroundFrame} />
        </Group>
      </Group>
      <Path path={outline} style="stroke" strokeWidth={loose ? 3 : 1.5} strokeJoin="round" color={loose ? '#FFFFFF' : 'rgba(255,255,255,0.75)'} />
    </Canvas>
  );
}

/** The board's dashed piece outlines, so the child sees the shape each piece needs. Fills the board. */
export function JigsawGuide({ edges, rows, cols, width, height }: { edges: JigsawEdges; rows: number; cols: number; width: number; height: number }) {
  const w = width / cols;
  const h = height / rows;
  const path = useMemo(() => {
    if (w <= 0) return null;
    const room = KNOB_ROOM * Math.min(w, h);
    // Skia 2 paths are immutable: gather every piece's outline, moved to its cell, in a builder.
    const all = Skia.PathBuilder.Make();
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const p = Skia.Path.MakeFromSVGString(piecePath(pieceSides(edges, rows, cols, r, c), w, h));
        if (p) all.addPath(p, Skia.Matrix().translate(c * w - room, r * h - room));
      }
    }
    return all.build();
  }, [edges, rows, cols, w, h]);
  if (!path) return null;
  return (
    <Canvas style={{ position: 'absolute', left: 0, top: 0, width, height }} pointerEvents="none">
      <Path path={path} style="stroke" strokeWidth={2} color="#D8CCB4">
        <DashPathEffect intervals={[7, 6]} />
      </Path>
    </Canvas>
  );
}
