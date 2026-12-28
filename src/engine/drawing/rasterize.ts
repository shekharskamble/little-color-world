// Free Drawing (docs/UX.md "Free Drawing"): the child's pen strokes as a pixel mask, so photoPage/convert.ts linesToPage
// can turn them into parts to colour. Pure TS.

import type { Stroke } from '../coloring/history';
import type { Mask } from '../photoPage/bitmap';

/**
 * Draws the strokes, in order, into a mask no larger than `maxSide` on its long side: each pen stroke is a chain of
 * round tips as wide as the pen; an eraser stroke (`erase`) clears what is under it again. Coordinates are page units
 * within `viewBox`.
 */
export function rasterizeStrokes(
  strokes: readonly Stroke[],
  viewBox: readonly [number, number, number, number],
  maxSide = 1200,
): Mask {
  const [, , pageW, pageH] = viewBox;
  const scale = maxSide / Math.max(pageW, pageH);
  const w = Math.max(1, Math.round(pageW * scale));
  const h = Math.max(1, Math.round(pageH * scale));
  const data = new Uint8Array(w * h);
  for (const s of strokes) {
    const r = Math.max(1, (s.width * scale) / 2);
    const value = s.erase ? 0 : 1;
    const p = s.points;
    if (p.length < 2) continue;
    // Tips close enough together that the chain reads as a smooth line.
    const step = Math.max(1, r * 0.4);
    stamp(data, w, h, p[0]! * scale, p[1]! * scale, r, value);
    for (let i = 2; i + 1 < p.length; i += 2) {
      const x0 = p[i - 2]! * scale;
      const y0 = p[i - 1]! * scale;
      const x1 = p[i]! * scale;
      const y1 = p[i + 1]! * scale;
      const n = Math.max(1, Math.ceil(Math.hypot(x1 - x0, y1 - y0) / step));
      for (let k = 1; k <= n; k++) stamp(data, w, h, x0 + ((x1 - x0) * k) / n, y0 + ((y1 - y0) * k) / n, r, value);
    }
  }
  return { width: w, height: h, data };
}

/** A filled disc, row by row (each row's half-width worked out once). */
function stamp(data: Uint8Array, w: number, h: number, cx: number, cy: number, r: number, value: number): void {
  const y0 = Math.max(0, Math.floor(cy - r));
  const y1 = Math.min(h - 1, Math.ceil(cy + r));
  for (let y = y0; y <= y1; y++) {
    const dy = y + 0.5 - cy;
    const half = r * r - dy * dy;
    if (half < 0) continue;
    const span = Math.sqrt(half);
    const x0 = Math.max(0, Math.ceil(cx - span - 0.5));
    const x1 = Math.min(w - 1, Math.floor(cx + span - 0.5));
    const row = y * w;
    for (let x = x0; x <= x1; x++) data[row + x] = value;
  }
}
