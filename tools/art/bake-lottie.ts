// Bakes the After Effects expressions in a Lottie file into plain keyframes. The app plays Lottie with Skia's Skottie,
// which (like lottie-ios) does not run expressions. Only the steady spins `$bm_mul(time, N)` (N degrees a second) are
// understood; any other expression stops the bake, so nothing changes silently.
//   npx tsx tools/art/bake-lottie.ts <in.json> <out.json>
import { readFileSync, writeFileSync } from 'node:fs';

type Json = { [k: string]: unknown };
const SPIN = /^var \$bm_rt;\n\$bm_rt = \$bm_mul\(time, (-?[\d.]+)\);$/;

function bake(node: unknown, fr: number, op: number): void {
  if (Array.isArray(node)) return node.forEach((n) => bake(n, fr, op));
  if (!node || typeof node !== 'object') return;
  const o = node as Json;
  if (typeof o.x === 'string') {
    const m = SPIN.exec(o.x);
    if (!m) throw new Error(`Unsupported expression: ${o.x}`);
    const perSecond = Number(m[1]);
    // Linear from 0 at frame 0 to the angle reached at the last frame.
    o.a = 1;
    o.k = [
      { t: 0, s: [0], i: { x: [1], y: [1] }, o: { x: [0], y: [0] } },
      { t: op, s: [(perSecond * op) / fr] },
    ];
    delete o.x;
  }
  Object.values(o).forEach((v) => bake(v, fr, op));
}

const [src, out] = process.argv.slice(2);
if (!src || !out) throw new Error('usage: bake-lottie.ts <in.json> <out.json>');
const anim = JSON.parse(readFileSync(src, 'utf8')) as Json & { fr: number; op: number };
bake(anim, anim.fr, anim.op);
writeFileSync(out, JSON.stringify(anim));
