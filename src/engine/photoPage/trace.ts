// Turns a pixel mask into smooth SVG path data (docs/ROADMAP.md D18). Pure TS.
//
// 1. Follow the pixel edges between the mask and the rest, giving closed loops (outer edges and holes).
// 2. Keep the corners and simplify each loop (Douglas–Peucker), so pixel staircases become straight runs.
// 3. Write each loop as quadratic curves through the midpoints of its sides, which rounds the corners.
// Holes come out as their own loops, so the path is drawn with the even-odd rule.

import type { Point } from '../geometry/path';

import type { Mask } from './bitmap';

// Directions: 0 right (+x), 1 down (+y), 2 left, 3 up. Pixel (x, y) covers [x, x+1] × [y, y+1].
const DX = [1, 0, -1, 0];
const DY = [0, 1, 0, -1];

/**
 * The closed loops around a mask, in pixel-corner coordinates. Each loop keeps the mask on its right, so outer edges run
 * clockwise on screen and holes the other way.
 */
export function boundaryLoops(m: Mask): Point[][] {
  const { width: w, height: h } = m;
  const vw = w + 1;
  // Up to two edges can leave a corner (where two pixels touch only diagonally); one bit per direction.
  const out = new Uint8Array(vw * (h + 1));
  const inside = (x: number, y: number) => x >= 0 && y >= 0 && x < w && y < h && m.data[y * w + x] === 1;
  let edges = 0;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (!inside(x, y)) continue;
      if (!inside(x, y - 1)) { out[y * vw + x]! |= 1 << 0; edges++; } // top edge, going right
      if (!inside(x + 1, y)) { out[y * vw + x + 1]! |= 1 << 1; edges++; } // right edge, going down
      if (!inside(x, y + 1)) { out[(y + 1) * vw + x + 1]! |= 1 << 2; edges++; } // bottom edge, going left
      if (!inside(x - 1, y)) { out[(y + 1) * vw + x]! |= 1 << 3; edges++; } // left edge, going up
    }
  }
  const loops: Point[][] = [];
  let scan = 0;
  while (edges > 0) {
    while (out[scan] === 0) scan++;
    const start = scan;
    let v = start;
    let dir = -1;
    const loop: Point[] = [];
    do {
      const bits = out[v]!;
      // Prefer turning right, then straight on, then left: at a diagonal touch this keeps the two pixels apart.
      let next = -1;
      if (dir < 0) next = lowestBit(bits);
      else {
        for (const turn of [1, 0, 3]) {
          const d = (dir + turn) % 4;
          if (bits & (1 << d)) { next = d; break; }
        }
      }
      if (next < 0) break; // cannot happen: every corner has as many edges in as out
      out[v] = bits & ~(1 << next);
      edges--;
      const x = v % vw;
      const y = (v - x) / vw;
      if (next !== dir) loop.push({ x, y }); // a corner
      dir = next;
      v = (y + DY[next]!) * vw + (x + DX[next]!);
    } while (v !== start);
    if (loop.length >= 3) loops.push(loop);
  }
  return loops;
}

function lowestBit(bits: number): number {
  for (let d = 0; d < 4; d++) if (bits & (1 << d)) return d;
  return -1;
}

/** Douglas–Peucker on a closed loop: drops points closer than `tolerance` to the line through their neighbours. */
export function simplifyLoop(loop: Point[], tolerance: number): Point[] {
  if (loop.length <= 4) return loop;
  // Split at the point farthest from the first, then simplify both halves as open lines.
  const a = loop[0]!;
  let far = 1;
  let best = -1;
  for (let i = 1; i < loop.length; i++) {
    const d = (loop[i]!.x - a.x) ** 2 + (loop[i]!.y - a.y) ** 2;
    if (d > best) { best = d; far = i; }
  }
  const first = simplifyLine(loop.slice(0, far + 1), tolerance);
  const second = simplifyLine([...loop.slice(far), a], tolerance);
  return [...first.slice(0, -1), ...second.slice(0, -1)];
}

function simplifyLine(pts: Point[], tolerance: number): Point[] {
  if (pts.length <= 2) return pts;
  const keep = new Uint8Array(pts.length);
  keep[0] = 1;
  keep[pts.length - 1] = 1;
  const stack: [number, number][] = [[0, pts.length - 1]];
  while (stack.length) {
    const [s, e] = stack.pop()!;
    const p = pts[s]!;
    const q = pts[e]!;
    const len = Math.hypot(q.x - p.x, q.y - p.y) || 1;
    let index = -1;
    let max = tolerance;
    for (let i = s + 1; i < e; i++) {
      const r = pts[i]!;
      const d = Math.abs((q.x - p.x) * (p.y - r.y) - (p.x - r.x) * (q.y - p.y)) / len;
      if (d > max) { max = d; index = i; }
    }
    if (index > 0) {
      keep[index] = 1;
      stack.push([s, index], [index, e]);
    }
  }
  return pts.filter((_, i) => keep[i]);
}

/** A corner turning by more than this (radians, about 75°) stays sharp instead of being rounded. */
const SHARP_TURN = 1.3;

/**
 * SVG path data for closed loops, scaled by `scale`, as smooth quadratic curves through the sides' midpoints. Sharp
 * corners (a wing tip, the corner of the photo) are kept as corners, since rounding a long side's corner would cut deep.
 */
export function loopsToPath(loops: Point[][], scale: number): string {
  const n = (v: number) => (Math.round(v * scale * 100) / 100).toString();
  const parts: string[] = [];
  for (const loop of loops) {
    if (loop.length < 3) continue;
    const mid = (a: Point, b: Point) => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });
    const start = mid(loop[loop.length - 1]!, loop[0]!);
    let d = `M${n(start.x)} ${n(start.y)}`;
    for (let i = 0; i < loop.length; i++) {
      const prev = loop[(i + loop.length - 1) % loop.length]!;
      const c = loop[i]!;
      const next = loop[(i + 1) % loop.length]!;
      const m = mid(c, next);
      let turn = Math.abs(Math.atan2(next.y - c.y, next.x - c.x) - Math.atan2(c.y - prev.y, c.x - prev.x));
      if (turn > Math.PI) turn = 2 * Math.PI - turn;
      d += turn > SHARP_TURN ? `L${n(c.x)} ${n(c.y)}L${n(m.x)} ${n(m.y)}` : `Q${n(c.x)} ${n(c.y)} ${n(m.x)} ${n(m.y)}`;
    }
    parts.push(`${d}Z`);
  }
  return parts.join('');
}
