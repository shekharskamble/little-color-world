import type { Point } from './path';

/** Uniform scale + translation mapping page (viewBox) units to screen points. */
export type ViewTransform = { scale: number; tx: number; ty: number };

/** Fits a page of `pageW × pageH` inside a `viewW × viewH` area, centered ("contain"). */
export function fitContain(pageW: number, pageH: number, viewW: number, viewH: number, padding = 0): ViewTransform {
  const availW = Math.max(1, viewW - padding * 2);
  const availH = Math.max(1, viewH - padding * 2);
  const scale = Math.min(availW / pageW, availH / pageH);
  return { scale, tx: (viewW - pageW * scale) / 2, ty: (viewH - pageH * scale) / 2 };
}

/** Fills a `viewW × viewH` area with the page, centered ("cover"); any overflow (a sliver at most) is cropped. */
export function fitCover(pageW: number, pageH: number, viewW: number, viewH: number): ViewTransform {
  const scale = Math.max(viewW / pageW, viewH / pageH);
  return { scale, tx: (viewW - pageW * scale) / 2, ty: (viewH - pageH * scale) / 2 };
}

/** Fits the page rectangle `rect` (x, y, width, height) inside the view, centered, with `padding` on every side. */
export function fitContainRect(rect: { x: number; y: number; width: number; height: number }, viewW: number, viewH: number, padding = 0): ViewTransform {
  const availW = Math.max(1, viewW - padding * 2);
  const availH = Math.max(1, viewH - padding * 2);
  const scale = Math.min(availW / Math.max(1, rect.width), availH / Math.max(1, rect.height));
  return { scale, tx: viewW / 2 - (rect.x + rect.width / 2) * scale, ty: viewH / 2 - (rect.y + rect.height / 2) * scale };
}

/** Scales a transform by `factor` about the view point (`cx`, `cy`), e.g. to enlarge a thumbnail around its centre. */
export function zoomAbout(t: ViewTransform, factor: number, cx: number, cy: number): ViewTransform {
  'worklet';
  return { scale: t.scale * factor, tx: cx - (cx - t.tx) * factor, ty: cy - (cy - t.ty) * factor };
}

export function screenToPage(t: ViewTransform, p: Point): Point {
  return { x: (p.x - t.tx) / t.scale, y: (p.y - t.ty) / t.scale };
}

export function pageToScreen(t: ViewTransform, p: Point): Point {
  return { x: p.x * t.scale + t.tx, y: p.y * t.scale + t.ty };
}

/** The page-space rectangle that covers a whole `viewW` × `viewH` box under `t`. */
export function viewRectInPage(t: ViewTransform, viewW: number, viewH: number): { x: number; y: number; width: number; height: number } {
  return { x: -t.tx / t.scale, y: -t.ty / t.scale, width: viewW / t.scale, height: viewH / t.scale };
}

// zoomAbout, clampZoom, pinchView and isZoomed are marked 'worklet' so the colouring canvas can run them on the UI
// thread while fingers move (a plain string, so this file stays pure TS).

/** The most a child can zoom in while colouring, as a multiple of the whole-picture view. */
export const MAX_ZOOM = 8;

/**
 * Keeps a zoomed view inside the page: never smaller than the whole-picture view `fit`, never more than `maxZoom` times
 * it, and never showing past the page's edges (a side smaller than the view stays centred).
 */
export function clampZoom(
  t: ViewTransform,
  fit: ViewTransform,
  pageW: number,
  pageH: number,
  viewW: number,
  viewH: number,
  maxZoom?: number,
): ViewTransform {
  'worklet';
  // In the body, not a default parameter: a worklet only brings along constants its body names.
  const most = maxZoom ?? MAX_ZOOM;
  const scale = Math.min(Math.max(t.scale, fit.scale), fit.scale * most);
  // Re-scale about the view centre if the scale had to change, so the clamp never jumps.
  const k = scale / t.scale;
  let tx = viewW / 2 - (viewW / 2 - t.tx) * k;
  let ty = viewH / 2 - (viewH / 2 - t.ty) * k;
  const w = pageW * scale;
  const h = pageH * scale;
  tx = w >= viewW ? Math.min(0, Math.max(viewW - w, tx)) : (viewW - w) / 2;
  ty = h >= viewH ? Math.min(0, Math.max(viewH - h, ty)) : (viewH - h) / 2;
  return { scale, tx, ty };
}

/**
 * A two-finger gesture: from the view `start`, zoom by `factor` about `focal` (view points, where the fingers began),
 * then move by (`dx`, `dy`), kept inside the page by clampZoom.
 */
export function pinchView(
  start: ViewTransform,
  fit: ViewTransform,
  factor: number,
  focal: { x: number; y: number },
  dx: number,
  dy: number,
  page: { w: number; h: number },
  view: { w: number; h: number },
  maxZoom?: number,
): ViewTransform {
  'worklet';
  // In the body, not a default parameter: a worklet only brings along constants its body names.
  const most = maxZoom ?? MAX_ZOOM;
  const lo = fit.scale / start.scale;
  const hi = (fit.scale * most) / start.scale;
  const z = zoomAbout(start, Math.min(Math.max(factor, lo), hi), focal.x, focal.y);
  return clampZoom({ scale: z.scale, tx: z.tx + dx, ty: z.ty + dy }, fit, page.w, page.h, view.w, view.h, most);
}

/** True when the view is zoomed in past the whole picture (with a little tolerance for rounding). */
export function isZoomed(t: ViewTransform, fit: ViewTransform): boolean {
  'worklet';
  return t.scale > fit.scale * 1.01;
}
