// Small bitmap helpers for turning a photo into a colouring page (docs/ROADMAP.md D18). Pure TS, no platform imports:
// the same code runs in the trial tool (Node) and could run in the app.

/** Decoded pixels, 4 bytes per pixel (RGBA), row by row. */
export type RgbaImage = { width: number; height: number; data: Uint8Array | Uint8ClampedArray };
/** One value per pixel, 0 (black) to 1 (white). */
export type Gray = { width: number; height: number; data: Float32Array };
/** 1 where the pixel belongs, 0 elsewhere. */
export type Mask = { width: number; height: number; data: Uint8Array };

/**
 * Shrinks the image so its long side is at most `maxSide`, averaging every source pixel a target pixel covers. Returns
 * the brightness (luma) and how coloured each pixel is (largest channel minus smallest): pencil and black marker lines
 * are dark and colourless, crayon colouring is coloured, so the two tell lines from colouring-in.
 */
export function toChannels(img: RgbaImage, maxSide: number): { luma: Gray; chroma: Gray } {
  const scale = Math.min(1, maxSide / Math.max(img.width, img.height));
  const w = Math.max(1, Math.round(img.width * scale));
  const h = Math.max(1, Math.round(img.height * scale));
  const luma = new Float32Array(w * h);
  const chroma = new Float32Array(w * h);
  if (w === img.width && h === img.height) {
    // Already the working size (the app draws the photo down first): one pixel each, comparisons written out.
    const src = img.data;
    for (let i = 0, p = 0; i < w * h; i++, p += 4) {
      const r = src[p]! / 255;
      const g = src[p + 1]! / 255;
      const b = src[p + 2]! / 255;
      luma[i] = 0.299 * r + 0.587 * g + 0.114 * b;
      const hi = r > g ? (r > b ? r : b) : g > b ? g : b;
      const lo = r < g ? (r < b ? r : b) : g < b ? g : b;
      chroma[i] = hi - lo;
    }
    return { luma: { width: w, height: h, data: luma }, chroma: { width: w, height: h, data: chroma } };
  }
  const sx = img.width / w;
  const sy = img.height / h;
  for (let y = 0; y < h; y++) {
    const y0 = Math.floor(y * sy);
    const y1 = Math.max(y0 + 1, Math.floor((y + 1) * sy));
    for (let x = 0; x < w; x++) {
      const x0 = Math.floor(x * sx);
      const x1 = Math.max(x0 + 1, Math.floor((x + 1) * sx));
      let r = 0;
      let g = 0;
      let b = 0;
      let n = 0;
      for (let yy = y0; yy < y1; yy++) {
        let i = (yy * img.width + x0) * 4;
        for (let xx = x0; xx < x1; xx++, i += 4) {
          r += img.data[i]!;
          g += img.data[i + 1]!;
          b += img.data[i + 2]!;
          n++;
        }
      }
      r /= n * 255;
      g /= n * 255;
      b /= n * 255;
      luma[y * w + x] = 0.299 * r + 0.587 * g + 0.114 * b;
      chroma[y * w + x] = Math.max(r, g, b) - Math.min(r, g, b);
    }
  }
  return { luma: { width: w, height: h, data: luma }, chroma: { width: w, height: h, data: chroma } };
}

/**
 * The paper's brightness under each pixel: the brightest value in blocks of about 1/40 of the long side, spread to the
 * neighbouring blocks and smoothed, then sampled back. Dividing by it evens out shadows and warm or dim light.
 */
export function paperLevel(g: Gray): Gray {
  const { width: w, height: h } = g;
  const block = Math.max(8, Math.round(Math.max(w, h) / 40));
  const gw = Math.ceil(w / block);
  const gh = Math.ceil(h / block);
  const grid = new Float32Array(gw * gh);
  // Hot loops are written for an engine without a JIT (Hermes): block indices precomputed, no Math calls per pixel.
  const colBlock = new Int32Array(w);
  for (let x = 0; x < w; x++) colBlock[x] = (x / block) | 0;
  for (let y = 0; y < h; y++) {
    const rowK = ((y / block) | 0) * gw;
    const row = y * w;
    for (let x = 0; x < w; x++) {
      const k = rowK + colBlock[x]!;
      const v = g.data[row + x]!;
      if (v > grid[k]!) grid[k] = v;
    }
  }
  // A thick marker stroke can fill a whole block, so take each block's brightest neighbour, then soften the steps.
  const spread = neighbourhood(grid, gw, gh, Math.max);
  const smooth = neighbourhood(spread, gw, gh, (...v: number[]) => v.reduce((a, b) => a + b, 0) / v.length);
  // Bilinear sampling: each column's two grid columns and weight are the same on every row.
  const cx0 = new Int32Array(w);
  const cx1 = new Int32Array(w);
  const ctx = new Float32Array(w);
  for (let x = 0; x < w; x++) {
    const fx = Math.min(gw - 1, Math.max(0, (x + 0.5) / block - 0.5));
    cx0[x] = Math.floor(fx);
    cx1[x] = Math.min(gw - 1, cx0[x]! + 1);
    ctx[x] = fx - cx0[x]!;
  }
  const out = new Float32Array(w * h);
  for (let y = 0; y < h; y++) {
    const fy = Math.min(gh - 1, Math.max(0, (y + 0.5) / block - 0.5));
    const y0 = Math.floor(fy);
    const r0 = y0 * gw;
    const r1 = Math.min(gh - 1, y0 + 1) * gw;
    const ty = fy - y0;
    const row = y * w;
    for (let x = 0; x < w; x++) {
      const a = cx0[x]!;
      const b = cx1[x]!;
      const tx = ctx[x]!;
      const top = smooth[r0 + a]! + (smooth[r0 + b]! - smooth[r0 + a]!) * tx;
      const bottom = smooth[r1 + a]! + (smooth[r1 + b]! - smooth[r1 + a]!) * tx;
      const v = top + (bottom - top) * ty;
      out[row + x] = v < 0.05 ? 0.05 : v;
    }
  }
  return { width: w, height: h, data: out };
}

function neighbourhood(grid: Float32Array, gw: number, gh: number, f: (...v: number[]) => number): Float32Array {
  const out = new Float32Array(grid.length);
  for (let y = 0; y < gh; y++) {
    for (let x = 0; x < gw; x++) {
      const v: number[] = [];
      for (let dy = -1; dy <= 1; dy++) {
        for (let dx = -1; dx <= 1; dx++) {
          const xx = x + dx;
          const yy = y + dy;
          if (xx >= 0 && yy >= 0 && xx < gw && yy < gh) v.push(grid[yy * gw + xx]!);
        }
      }
      out[y * gw + x] = f(...v);
    }
  }
  return out;
}

const FAR = 1 << 28;

/**
 * Approximate distance (in pixels) from every pixel to the nearest pixel where `source` is 1: the two-pass 3-4
 * chamfer transform, within about 8% of the true distance. Integer steps (3 across, 4 diagonally), divided by 3 at the
 * end; the comparisons are written out because Math.min calls are slow without a JIT.
 */
export function distanceTo(source: Mask): Float32Array {
  const d = chamfer(source);
  const out = new Float32Array(d.length);
  for (let i = 0; i < d.length; i++) out[i] = d[i]! / 3;
  return out;
}

/** The chamfer distances in thirds of a pixel (3 across, 4 diagonally), for comparing without converting. */
function chamfer(source: Mask): Int32Array {
  const { width: w, height: h } = source;
  const n = w * h;
  const d = new Int32Array(n);
  const src = source.data;
  for (let i = 0; i < n; i++) d[i] = src[i] ? 0 : FAR;
  for (let y = 0; y < h; y++) {
    const row = y * w;
    for (let x = 0; x < w; x++) {
      const i = row + x;
      let v = d[i]!;
      if (v === 0) continue;
      let c: number;
      if (x > 0) {
        c = d[i - 1]! + 3;
        if (c < v) v = c;
      }
      if (y > 0) {
        const j = i - w;
        c = d[j]! + 3;
        if (c < v) v = c;
        if (x > 0) {
          c = d[j - 1]! + 4;
          if (c < v) v = c;
        }
        if (x < w - 1) {
          c = d[j + 1]! + 4;
          if (c < v) v = c;
        }
      }
      d[i] = v;
    }
  }
  for (let y = h - 1; y >= 0; y--) {
    const row = y * w;
    for (let x = w - 1; x >= 0; x--) {
      const i = row + x;
      let v = d[i]!;
      if (v === 0) continue;
      let c: number;
      if (x < w - 1) {
        c = d[i + 1]! + 3;
        if (c < v) v = c;
      }
      if (y < h - 1) {
        const j = i + w;
        c = d[j]! + 3;
        if (c < v) v = c;
        if (x < w - 1) {
          c = d[j + 1]! + 4;
          if (c < v) v = c;
        }
        if (x > 0) {
          c = d[j - 1]! + 4;
          if (c < v) v = c;
        }
      }
      d[i] = v;
    }
  }
  return d;
}

/** Grows the mask by `r` pixels. */
export function dilate(m: Mask, r: number): Mask {
  if (r <= 0) return m;
  return within(chamfer(m), r, m.width, m.height);
}

/** Pixels within `r` pixels, from chamfer distances. */
export function within(d: Int32Array, r: number, width: number, height: number): Mask {
  const limit = Math.round(r * 3);
  const out = new Uint8Array(d.length);
  for (let i = 0; i < out.length; i++) out[i] = d[i]! <= limit ? 1 : 0;
  return { width, height, data: out };
}

/** Chamfer distances (thirds of a pixel) to the mask, for several thresholds from one pass (see `within`). */
export function distancesTo(m: Mask): Int32Array {
  return chamfer(m);
}

/**
 * Grows the mask by `rings` pixels, one ring of 8 neighbours at a time. Much cheaper than `dilate` for one or two
 * pixels, which matters on Hermes (no JIT).
 */
export function growRings(m: Mask, rings: number): Mask {
  const { width: w, height: h } = m;
  let src = m.data;
  for (let k = 0; k < rings; k++) {
    const out = new Uint8Array(src.length);
    for (let y = 0; y < h; y++) {
      const row = y * w;
      for (let x = 0; x < w; x++) {
        const i = row + x;
        if (!src[i]) continue;
        out[i] = 1;
        const l = x > 0;
        const r = x < w - 1;
        if (l) out[i - 1] = 1;
        if (r) out[i + 1] = 1;
        if (y > 0) {
          out[i - w] = 1;
          if (l) out[i - w - 1] = 1;
          if (r) out[i - w + 1] = 1;
        }
        if (y < h - 1) {
          out[i + w] = 1;
          if (l) out[i + w - 1] = 1;
          if (r) out[i + w + 1] = 1;
        }
      }
    }
    src = out;
  }
  return { width: w, height: h, data: src };
}

/** Shrinks the mask by `r` pixels. */
export function erode(m: Mask, r: number): Mask {
  if (r <= 0) return m;
  const d = chamfer(invert(m));
  const limit = Math.round(r * 3);
  const out = new Uint8Array(m.data.length);
  for (let i = 0; i < out.length; i++) out[i] = m.data[i] && d[i]! > limit ? 1 : 0;
  return { width: m.width, height: m.height, data: out };
}

export function invert(m: Mask): Mask {
  const out = new Uint8Array(m.data.length);
  for (let i = 0; i < out.length; i++) out[i] = m.data[i] ? 0 : 1;
  return { width: m.width, height: m.height, data: out };
}

export type Components = {
  /** Component number per pixel, 0 where the mask is 0, otherwise 1..count. */
  labels: Int32Array;
  count: number;
  /** Pixels per component, indexed by label. */
  sizes: number[];
  /** Whether the component touches the image edge, indexed by label. */
  touchesEdge: boolean[];
};

/** Labels the connected parts of a mask, joining pixels across sides (4) or also across corners (8). */
export function components(m: Mask, connectivity: 4 | 8): Components {
  const { width: w, height: h } = m;
  const n = w * h;
  const data = m.data;
  const labels = new Int32Array(n);
  const sizes = [0];
  const touchesEdge = [false];
  const stack = new Int32Array(n);
  const diagonal = connectivity === 8;
  let count = 0;
  for (let start = 0; start < n; start++) {
    if (!data[start] || labels[start]) continue;
    count++;
    let size = 0;
    let edge = false;
    let top = 0;
    stack[top++] = start;
    labels[start] = count;
    while (top > 0) {
      const i = stack[--top]!;
      size++;
      const x = i % w;
      const left = x > 0;
      const right = x < w - 1;
      const up = i >= w;
      const down = i < n - w;
      if (!left || !right || !up || !down) edge = true;
      // Written out (no inner loops or closures): this runs for every pixel, and Hermes has no JIT.
      let j: number;
      if (left) {
        j = i - 1;
        if (data[j] && !labels[j]) { labels[j] = count; stack[top++] = j; }
      }
      if (right) {
        j = i + 1;
        if (data[j] && !labels[j]) { labels[j] = count; stack[top++] = j; }
      }
      if (up) {
        j = i - w;
        if (data[j] && !labels[j]) { labels[j] = count; stack[top++] = j; }
        if (diagonal) {
          if (left) { j = i - w - 1; if (data[j] && !labels[j]) { labels[j] = count; stack[top++] = j; } }
          if (right) { j = i - w + 1; if (data[j] && !labels[j]) { labels[j] = count; stack[top++] = j; } }
        }
      }
      if (down) {
        j = i + w;
        if (data[j] && !labels[j]) { labels[j] = count; stack[top++] = j; }
        if (diagonal) {
          if (left) { j = i + w - 1; if (data[j] && !labels[j]) { labels[j] = count; stack[top++] = j; } }
          if (right) { j = i + w + 1; if (data[j] && !labels[j]) { labels[j] = count; stack[top++] = j; } }
        }
      }
    }
    sizes.push(size);
    touchesEdge.push(edge);
  }
  return { labels, count, sizes, touchesEdge };
}
