import { fillBaseColor } from '@/content/schema/fill';
import type { ColoringPage } from '@/content/schema/page';

/**
 * The blank page as an SVG document for printing (My Pages only: the built-in pictures' licences do not allow it,
 * docs/ROADMAP.md D17). Unlocked parts are white; locked ones (the lines) keep their colour.
 */
export function pageToSvg(page: ColoringPage): string {
  const [, , w, h] = page.viewBox;
  const paths = page.regions
    .map((r) => {
      const fill = r.locked ? ((r.defaultFill && fillBaseColor(r.defaultFill)) ?? page.outlineColor) : '#FFFFFF';
      return `<path d="${r.d}" fill="${fill}" fill-rule="${r.fillRule}"/>`;
    })
    .join('');
  const strokes = page.outline
    .map(
      (o) =>
        `<path d="${o.d}" fill="none" stroke="${page.outlineColor}" stroke-width="${o.strokeWidth}" stroke-linecap="${o.lineCap}" stroke-linejoin="${o.lineJoin}"/>`,
    )
    .join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" preserveAspectRatio="xMidYMid meet">${paths}${strokes}</svg>`;
}

/** An HTML page that prints the SVG as large as the paper allows, with a small margin. */
export function printHtml(page: ColoringPage): string {
  return `<!doctype html><html><head><meta charset="utf-8"><style>
@page { margin: 12mm; }
html, body { margin: 0; height: 100%; }
svg { display: block; width: 100%; height: 100%; }
</style></head><body>${pageToSvg(page)}</body></html>`;
}

/** Landscape paper for a wide page. */
export function isLandscape(page: ColoringPage): boolean {
  return page.viewBox[2] >= page.viewBox[3];
}
