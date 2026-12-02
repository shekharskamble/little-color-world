// Dot to Dot: numbered dots around a picture's outer edge, joined in order by the child (docs/UX.md "Dot to Dot").
// The dots are worked out once by `npm run lcw -- dots add` (tracing the picture's silhouette is too slow for an
// iPad) and saved in content/dots.json; the game itself only needs `connectMove`.

import type { PreparedRegion } from '../coloring/hitTest';
import { dist, type Point } from '../geometry/path';
import { boundsContain, containsPoint } from '../geometry/polygon';

/** How close (page units) a finger must come to the next dot to join it. Generous for ages 2–5. */
export const DOT_REACH = 52;

/**
 * Joins dots from a finger movement. `joined` is how many dots are joined so far (the first dot starts joined, so it
 * begins at 1); the result is the new count. A tap (`from` null) on the next dot joins it too. A fast swipe can join
 * several dots in order; it never skips one. All `dots.length` joined means the shape closes back to dot 1: done.
 */
export function connectMove(dots: readonly Point[], joined: number, from: Point | null, to: Point, reach = DOT_REACH): number {
  const start = from ?? to;
  const steps = Math.max(1, Math.ceil(dist(start, to) / (reach / 2)));
  let n = joined;
  for (let i = 0; i <= steps && n < dots.length; i++) {
    const t = i / steps;
    const p = { x: start.x + t * (to.x - start.x), y: start.y + t * (to.y - start.y) };
    while (n < dots.length && dist(p, dots[n]!) <= reach) n++;
  }
  return n;
}

export function isDotsDone(dots: readonly Point[], joined: number): boolean {
  return joined >= dots.length;
}

/**
 * Where each dot's number goes: `offset` units straight out from the shape, along the bisector of the two edges that
 * meet at the dot. Dots run clockwise on screen (y down), so "out" is to the left of travel.
 */
export function numberSpots(dots: readonly Point[], offset: number): Point[] {
  return dots.map((p, i) => {
    const prev = dots[(i - 1 + dots.length) % dots.length]!;
    const next = dots[(i + 1) % dots.length]!;
    const n1 = outward(prev, p);
    const n2 = outward(p, next);
    let nx = n1.x + n2.x;
    let ny = n1.y + n2.y;
    const len = Math.hypot(nx, ny);
    // A hairpin turn: the two normals cancel, so step out along the incoming edge's normal.
    if (len < 1e-6) [nx, ny] = [n1.x, n1.y];
    else [nx, ny] = [nx / len, ny / len];
    return { x: p.x + nx * offset, y: p.y + ny * offset };
  });
}

function outward(a: Point, b: Point): Point {
  const len = dist(a, b) || 1;
  return { x: (b.y - a.y) / len, y: -(b.x - a.x) / len };
}

/**
 * The outer edge of a picture (every region but `background`, locked ones included) as a closed polygon, clockwise
 * on screen. The picture is sampled on a grid `step` units apart; gaps narrower than `close` cells (the outline's
 * width between parts) are closed and holes filled, and only the biggest piece is kept.
 */
export function silhouette(regions: readonly PreparedRegion[], width: number, height: number, step = 4, close = 3): Point[] {
  const parts = regions.filter((r) => r.id !== 'background');
  const nx = Math.ceil(width / step) + 1;
  const ny = Math.ceil(height / step) + 1;
  let grid: Uint8Array = new Uint8Array(nx * ny);
  for (let j = 0; j < ny; j++) {
    for (let i = 0; i < nx; i++) {
      const p = { x: i * step, y: j * step };
      if (parts.some((r) => boundsContain(r.bounds, p) && containsPoint(r.subpaths, p, r.fillRule))) grid[j * nx + i] = 1;
    }
  }
  grid = erode(dilate(grid, nx, ny, close), nx, ny, close);
  grid = biggestPiece(fillHoles(grid, nx, ny), nx, ny);
  const edge = traceEdge(grid, nx, ny).map(([i, j]) => ({ x: i * step, y: j * step }));
  return signedArea(edge) < 0 ? edge.reverse() : edge;
}

/**
 * A closed polygon cut down to about `count` points, keeping the ones that matter most to the shape (Visvalingam: drop
 * the point whose triangle with its neighbours is smallest, again and again). Points closer than `minGap` to a
 * neighbour are dropped too (the less important of the two), so no two dots crowd each other; that can leave fewer
 * than `count`. Starts at the top-most point, same direction.
 */
export function simplifyClosed(points: readonly Point[], count: number, minGap = 0): Point[] {
  const pts = [...points];
  const weight = (i: number) => {
    const a = pts[(i - 1 + pts.length) % pts.length]!;
    const b = pts[i]!;
    const c = pts[(i + 1) % pts.length]!;
    return Math.abs((b.x - a.x) * (c.y - a.y) - (c.x - a.x) * (b.y - a.y));
  };
  while (pts.length > 3) {
    let drop = -1;
    if (pts.length > count) {
      let least = Infinity;
      for (let i = 0; i < pts.length; i++) {
        const w = weight(i);
        if (w < least) [drop, least] = [i, w];
      }
    } else {
      for (let i = 0; i < pts.length && drop < 0; i++) {
        const j = (i + 1) % pts.length;
        if (dist(pts[i]!, pts[j]!) < minGap) drop = weight(i) < weight(j) ? i : j;
      }
    }
    if (drop < 0) break;
    pts.splice(drop, 1);
  }
  let top = 0;
  pts.forEach((p, i) => {
    if (p.y < pts[top]!.y) top = i;
  });
  return [...pts.slice(top), ...pts.slice(0, top)];
}

/** Twice the signed area; positive is clockwise on screen (y down). */
export function signedArea(points: readonly Point[]): number {
  let s = 0;
  for (let i = 0; i < points.length; i++) {
    const a = points[i]!;
    const b = points[(i + 1) % points.length]!;
    s += a.x * b.y - b.x * a.y;
  }
  return s;
}

function dilate(g: Uint8Array, nx: number, ny: number, r: number): Uint8Array {
  return morph(g, nx, ny, r, 1);
}

function erode(g: Uint8Array, nx: number, ny: number, r: number): Uint8Array {
  return morph(g, nx, ny, r, 0);
}

/** Dilation (`want` 1: any cell within `r` set) or erosion (`want` 0: any cell within `r` clear), square window. */
function morph(g: Uint8Array, nx: number, ny: number, r: number, want: 0 | 1): Uint8Array {
  const out = new Uint8Array(g.length);
  for (let j = 0; j < ny; j++) {
    for (let i = 0; i < nx; i++) {
      let hit = false;
      for (let dj = -r; dj <= r && !hit; dj++) {
        for (let di = -r; di <= r && !hit; di++) {
          const x = i + di;
          const y = j + dj;
          const v = x < 0 || y < 0 || x >= nx || y >= ny ? 0 : g[y * nx + x]!;
          if (v === want) hit = true;
        }
      }
      out[j * nx + i] = want === 1 ? (hit ? 1 : 0) : hit ? 0 : 1;
    }
  }
  return out;
}

/** Clear cells not reachable from the grid's border become set (holes inside the picture are filled). */
function fillHoles(g: Uint8Array, nx: number, ny: number): Uint8Array {
  const outside = new Uint8Array(g.length);
  const stack: number[] = [];
  const push = (i: number, j: number) => {
    if (i < 0 || j < 0 || i >= nx || j >= ny) return;
    const k = j * nx + i;
    if (g[k] || outside[k]) return;
    outside[k] = 1;
    stack.push(k);
  };
  for (let i = 0; i < nx; i++) {
    push(i, 0);
    push(i, ny - 1);
  }
  for (let j = 0; j < ny; j++) {
    push(0, j);
    push(nx - 1, j);
  }
  while (stack.length) {
    const k = stack.pop()!;
    const i = k % nx;
    const j = (k - i) / nx;
    push(i + 1, j);
    push(i - 1, j);
    push(i, j + 1);
    push(i, j - 1);
  }
  return outside.map((o) => (o ? 0 : 1));
}

/** Only the largest 4-connected group of set cells. */
function biggestPiece(g: Uint8Array, nx: number, ny: number): Uint8Array {
  const label = new Int32Array(g.length);
  let best = 0;
  let bestSize = 0;
  let next = 0;
  for (let k = 0; k < g.length; k++) {
    if (!g[k] || label[k]) continue;
    next++;
    let size = 0;
    const stack = [k];
    label[k] = next;
    while (stack.length) {
      const c = stack.pop()!;
      size++;
      const i = c % nx;
      const j = (c - i) / nx;
      for (const [x, y] of [
        [i + 1, j],
        [i - 1, j],
        [i, j + 1],
        [i, j - 1],
      ] as const) {
        if (x < 0 || y < 0 || x >= nx || y >= ny) continue;
        const n = y * nx + x;
        if (g[n] && !label[n]) {
          label[n] = next;
          stack.push(n);
        }
      }
    }
    if (size > bestSize) [best, bestSize] = [next, size];
  }
  const out = new Uint8Array(g.length);
  for (let k = 0; k < g.length; k++) if (best > 0 && label[k] === best) out[k] = 1;
  return out;
}

/** The border cells of the single set piece, in order around it (Moore neighbour tracing). */
function traceEdge(g: Uint8Array, nx: number, ny: number): [number, number][] {
  const at = (i: number, j: number) => i >= 0 && j >= 0 && i < nx && j < ny && g[j * nx + i] === 1;
  let start: [number, number] | null = null;
  for (let k = 0; k < g.length && !start; k++) if (g[k]) start = [k % nx, Math.floor(k / nx)];
  if (!start) return [];
  // Neighbours clockwise on screen, starting west.
  const dirs: [number, number][] = [
    [-1, 0],
    [-1, -1],
    [0, -1],
    [1, -1],
    [1, 0],
    [1, 1],
    [0, 1],
    [-1, 1],
  ];
  const out: [number, number][] = [start];
  let cur = start;
  // The scan found `start` from the west, so the cell to its west is clear: begin the search there.
  let back = 0;
  for (let guard = 0; guard < g.length * 4; guard++) {
    let found = -1;
    for (let s = 1; s <= 8; s++) {
      const d = (back + s) % 8;
      if (at(cur[0] + dirs[d]![0], cur[1] + dirs[d]![1])) {
        found = d;
        break;
      }
    }
    if (found < 0) break; // a single cell
    const nextCell: [number, number] = [cur[0] + dirs[found]![0], cur[1] + dirs[found]![1]];
    if (nextCell[0] === start[0] && nextCell[1] === start[1]) break;
    out.push(nextCell);
    cur = nextCell;
    // Search the next cell's neighbours from just past the one we came from.
    back = (found + 5) % 8;
  }
  return out;
}
