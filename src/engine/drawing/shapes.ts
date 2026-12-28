// Free Drawing's shapes (docs/UX.md "Free Drawing", owner 2026-12-28): ready-made closed outlines a toddler can place,
// so every shape fills cleanly. They are ordinary pen strokes, so undo, the eraser, the tick and colouring treat them
// like any line. Pure TS.

import type { Stroke } from '../coloring/history';

export const SHAPES = ['circle', 'square', 'triangle', 'star', 'heart'] as const;
export type ShapeId = (typeof SHAPES)[number];

/** A tap places a medium shape; dragging sizes it between these (page units, centre to edge). */
export const SHAPE_DEFAULT_R = 110;
export const SHAPE_MIN_R = 40;
export const SHAPE_MAX_R = 360;
/** A press that moves less than this is a tap. */
const TAP_MOVE = 16;

/** The shape's corners or curve, centred on 0,0 with radius 1, y down, starting at the top. */
function outline(shape: ShapeId): [number, number][] {
  switch (shape) {
    case 'circle':
      return Array.from({ length: 72 }, (_, i) => {
        const a = (i / 72) * 2 * Math.PI - Math.PI / 2;
        return [Math.cos(a), Math.sin(a)];
      });
    case 'square':
      return [
        [-0.82, -0.82],
        [0.82, -0.82],
        [0.82, 0.82],
        [-0.82, 0.82],
      ];
    case 'triangle':
      // Equilateral, point up, nudged down so it sits centred on the finger.
      return [-90, 30, 150].map((deg) => {
        const a = (deg * Math.PI) / 180;
        return [Math.cos(a), Math.sin(a) + 0.12];
      });
    case 'star':
      return Array.from({ length: 10 }, (_, i) => {
        const a = (i / 10) * 2 * Math.PI - Math.PI / 2;
        const r = i % 2 === 0 ? 1 : 0.45;
        return [r * Math.cos(a), r * Math.sin(a) + 0.05];
      });
    case 'heart':
      // The classic heart curve, upright.
      return Array.from({ length: 72 }, (_, i) => {
        const t = (i / 72) * 2 * Math.PI;
        const x = 16 * Math.sin(t) ** 3;
        const y = 13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t);
        return [x / 17, -y / 17 - 0.05];
      });
  }
}

/**
 * The shape as a closed stroke at (cx, cy) with radius r. The outline is filled in with points about 4 units apart, so
 * the canvas's smooth line keeps the corners sharp, and the end runs a little past the start so it always closes.
 */
export function shapeStroke(shape: ShapeId, cx: number, cy: number, r: number, base: Omit<Stroke, 'points'>): Stroke {
  const corners = outline(shape).map(([x, y]) => [cx + x * r, cy + y * r] as const);
  const points: number[] = [];
  const loop = [...corners, corners[0]!, corners[1]!];
  for (let i = 0; i + 1 < loop.length; i++) {
    const [x0, y0] = loop[i]!;
    const [x1, y1] = loop[i + 1]!;
    // The last leg only goes a third of the way: just past the start, so the line overlaps itself.
    const share = i === loop.length - 2 ? 0.34 : 1;
    const n = Math.max(1, Math.ceil((Math.hypot(x1 - x0, y1 - y0) * share) / 4));
    for (let k = i === 0 ? 0 : 1; k <= n; k++) {
      const t = (k / n) * share;
      points.push(Math.round((x0 + (x1 - x0) * t) * 10) / 10, Math.round((y0 + (y1 - y0) * t) * 10) / 10);
    }
  }
  return { ...base, points };
}

/** The size follows the average of the finger's last few points, so a wobbling fingertip does not make it pulse. */
const SMOOTH_POINTS = 3;

/**
 * The shape a finger asked for: centred where it pressed and as big as the finger is far from there right now, so
 * dragging out grows it and dragging back shrinks it (owner 2026-12-28: it only grew). While the finger is down the
 * size starts at the smallest and follows it smoothly; a tap, a press that lifts without moving away, gives the medium
 * size (owner 2026-12-28, TestFlight: the shape jumped big and small, because a press showed the medium size and the
 * first move snapped it down to the smallest, and fingertip wobble made it pulse). Kept between the smallest and
 * largest sizes. `lifted` is false for the live shape under the finger, true when the finger lifts.
 */
export function fingerToShape(shape: ShapeId, finger: Stroke, lifted = true): Stroke {
  const p = finger.points;
  const cx = p[0] ?? 0;
  const cy = p[1] ?? 0;
  let moved = false;
  for (let i = 2; i + 1 < p.length; i += 2) if (Math.hypot(p[i]! - cx, p[i + 1]! - cy) >= TAP_MOVE) moved = true;
  const { points: _, ...base } = finger;
  if (lifted && !moved) return shapeStroke(shape, cx, cy, SHAPE_DEFAULT_R, base);
  const count = Math.min(SMOOTH_POINTS, p.length / 2);
  let sx = 0;
  let sy = 0;
  for (let k = 0; k < count; k++) {
    sx += p[p.length - 2 - 2 * k]!;
    sy += p[p.length - 1 - 2 * k]!;
  }
  const r = Math.max(SHAPE_MIN_R, Math.min(SHAPE_MAX_R, Math.hypot(sx / count - cx, sy / count - cy)));
  return shapeStroke(shape, cx, cy, r, base);
}
