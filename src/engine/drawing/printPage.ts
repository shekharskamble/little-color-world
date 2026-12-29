// Printing a child's own drawing (owner 2026-12-29: "print and save to photos for draw mode"). Only their own pages:
// the built-in pictures' licences do not allow printing (docs/ROADMAP.md D17). Pure TS: the HTML that iOS's print
// dialog (AirPrint, expo-print) lays out on paper.

import { fillBaseColor } from '../../content/schema/fill';
import type { ColoringPage } from '../../content/schema/page';

/** The blank page as an SVG document: unlocked parts white, locked ones (the drawing's lines) in their colour. */
export function linesSvg(page: ColoringPage): string {
  const [, , w, h] = page.viewBox;
  const parts = page.regions
    .map((r) => {
      const fill = r.locked ? ((r.defaultFill && fillBaseColor(r.defaultFill)) ?? page.outlineColor) : '#FFFFFF';
      return `<path d="${r.d}" fill="${fill}" fill-rule="${r.fillRule}"/>`;
    })
    .join('');
  const lines = page.outline
    .map(
      (o) =>
        `<path d="${o.d}" fill="none" stroke="${page.outlineColor}" stroke-width="${o.strokeWidth}" stroke-linecap="${o.lineCap}" stroke-linejoin="${o.lineJoin}"/>`,
    )
    .join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" preserveAspectRatio="xMidYMid meet">${parts}${lines}</svg>`;
}

/** An HTML page that prints `body` (an SVG or an image) as large as the paper allows, with a small margin. */
export function printHtml(body: string): string {
  return `<!doctype html><html><head><meta charset="utf-8"><style>
@page { margin: 12mm; }
html, body { margin: 0; height: 100%; }
svg, img { display: block; width: 100%; height: 100%; object-fit: contain; }
</style></head><body>${body}</body></html>`;
}

/** The coloured picture, a PNG given as base64, as an image for printHtml. */
export function pictureImg(base64Png: string): string {
  return `<img src="data:image/png;base64,${base64Png}" alt=""/>`;
}

/** Landscape paper for a wide page. */
export function isLandscape(page: ColoringPage): boolean {
  return page.viewBox[2] >= page.viewBox[3];
}
