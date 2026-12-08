// Draws the built-in seasonal backdrops (src/content/schema/season.ts) and writes content/seasons/<id>.json.
//   npx tsx tools/seasons/draw.ts
// Each piece of art is drawn in its own viewBox and pinned to an edge of the screen in scenery units (a hundredth of
// the screen's short side, like the meadow). Raise a season's `version` whenever its drawing or dates change, so a
// downloaded copy with the same id is only preferred when it is newer.
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';

import { Season, type Season as SeasonT } from '../../src/content/schema/season';

type Shape = { d: string; fill?: string; stroke?: string; width?: number; opacity?: number };

const n = (v: number) => String(Math.round(v * 100) / 100);
const circle = (cx: number, cy: number, r: number) =>
  `M${n(cx - r)} ${n(cy)}A${n(r)} ${n(r)} 0 1 0 ${n(cx + r)} ${n(cy)}A${n(r)} ${n(r)} 0 1 0 ${n(cx - r)} ${n(cy)}Z`;
const ellipse = (cx: number, cy: number, rx: number, ry: number) =>
  `M${n(cx - rx)} ${n(cy)}A${n(rx)} ${n(ry)} 0 1 0 ${n(cx + rx)} ${n(cy)}A${n(rx)} ${n(ry)} 0 1 0 ${n(cx - rx)} ${n(cy)}Z`;
const rrect = (x: number, y: number, w: number, h: number, r: number) =>
  `M${n(x + r)} ${n(y)}H${n(x + w - r)}A${n(r)} ${n(r)} 0 0 1 ${n(x + w)} ${n(y + r)}V${n(y + h - r)}A${n(r)} ${n(r)} 0 0 1 ${n(x + w - r)} ${n(y + h)}H${n(x + r)}A${n(r)} ${n(r)} 0 0 1 ${n(x)} ${n(y + h - r)}V${n(y + r)}A${n(r)} ${n(r)} 0 0 1 ${n(x + r)} ${n(y)}Z`;
const fill = (d: string, f: string, stroke?: string, width?: number): Shape => ({ d, fill: f, ...(stroke ? { stroke, width } : {}) });
const line = (d: string, stroke: string, width: number): Shape => ({ d, stroke, width });
const star = (cx: number, cy: number, r: number) => {
  const pts = Array.from({ length: 10 }, (_, i) => {
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    const rr = i % 2 ? r * 0.45 : r;
    return `${n(cx + Math.cos(a) * rr)} ${n(cy + Math.sin(a) * rr)}`;
  });
  return `M${pts.join('L')}Z`;
};

const INK = '#3B2E4A';
const CHEEK = '#F7A6B8';

// ---------- Christmas: Snowy Meadow ----------

const SNOW_LINE = '#BFD9F2';

/** A Santa hat that sits on the meadow's sun (the sun is at 11, 12 with radius 5.5 units). */
const santaHat: Shape[] = [
  fill('M14 56C18 26 44 4 72 8C88 10 96 22 94 36L86 56Z', '#E53935', '#C62828', 2.5),
  fill(circle(92, 36, 9), '#FFFFFF', '#DCE6F0', 2),
  fill(rrect(4, 50, 92, 18, 9), '#FFFFFF', '#DCE6F0', 2),
];

const snowman: Shape[] = [
  line('M16 66L4 54M8 58L2 59M54 66L66 54M62 58L68 59', '#8A5A3B', 3.5),
  fill(circle(35, 82, 25), '#FFFFFF', SNOW_LINE, 3),
  fill(circle(35, 42, 17), '#FFFFFF', SNOW_LINE, 3),
  fill(circle(29, 38, 2.4), INK),
  fill(circle(41, 38, 2.4), INK),
  fill(ellipse(25.5, 45, 3, 2), CHEEK),
  fill(ellipse(44.5, 45, 3, 2), CHEEK),
  fill('M35 42L47 45L35 47.5Z', '#F7931E', '#E07B12', 1.5),
  line('M30 50Q35 53.5 40 50', INK, 2),
  fill('M18 55Q35 63 52 55L53 62Q35 70 17 62Z', '#E53935', '#C62828', 1.5),
  fill(rrect(41, 59, 8, 18, 3), '#E53935', '#C62828', 1.5),
  fill(circle(35, 77, 2.6), INK),
  fill(circle(35, 89, 2.6), INK),
];

function pine(cx: number, base: number, s: number, ornaments: boolean): Shape[] {
  const p = (dx: number, dy: number) => `${n(cx + dx * s)} ${n(base - dy * s)}`;
  const tree = `M${p(0, 100)}L${p(-22, 64)}H${p(-12, 64).split(' ')[0]}L${p(-30, 34)}H${p(-18, 34).split(' ')[0]}L${p(-38, 10)}H${p(38, 10).split(' ')[0]}L${p(18, 34)}H${p(30, 34).split(' ')[0]}L${p(12, 64)}H${p(22, 64).split(' ')[0]}Z`;
  const shapes: Shape[] = [
    fill(rrect(cx - 5 * s, base - 12 * s, 10 * s, 12 * s, 2 * s), '#8A5A3B'),
    fill(tree, '#3E9B5A', '#2E7A45', 2),
    // Snow on each tier.
    fill(`M${p(0, 100)}L${p(-11, 82)}Q${p(0, 86)} ${p(11, 82)}Z`, '#FFFFFF'),
    fill(`M${p(-22, 64)}Q${p(-11, 58)} ${p(0, 64)}Q${p(11, 58)} ${p(22, 64)}Q${p(0, 70)} ${p(-22, 64)}Z`, '#FFFFFF'),
    fill(`M${p(-30, 34)}Q${p(-15, 28)} ${p(0, 34)}Q${p(15, 28)} ${p(30, 34)}Q${p(0, 40)} ${p(-30, 34)}Z`, '#FFFFFF'),
    fill(`M${p(-38, 10)}Q${p(-19, 4)} ${p(0, 10)}Q${p(19, 4)} ${p(38, 10)}Q${p(0, 16)} ${p(-38, 10)}Z`, '#FFFFFF'),
  ];
  if (ornaments) {
    const balls: [number, number, string][] = [
      [-10, 48, '#E53935'],
      [12, 44, '#4AA3EE'],
      [-18, 22, '#F5C518'],
      [4, 24, '#F2709C'],
      [22, 18, '#E53935'],
    ];
    for (const [dx, dy, c] of balls) shapes.push(fill(circle(cx + dx * s, base - dy * s, 3.4 * s), c));
    shapes.push(fill(star(cx, base - 103 * s, 10 * s), '#FFC93C', '#F2A81D', 1.5));
  }
  return shapes;
}

function present(x: number, y: number, w: number, h: number, box: string, ribbon: string): Shape[] {
  return [
    fill(rrect(x, y, w, h, 2), box),
    fill(`M${n(x + w / 2 - 3)} ${n(y)}H${n(x + w / 2 + 3)}V${n(y + h)}H${n(x + w / 2 - 3)}Z`, ribbon),
    fill(`M${n(x + w / 2)} ${n(y)}Q${n(x + w / 2 - 10)} ${n(y - 10)} ${n(x + w / 2 - 9)} ${n(y - 2)}Z`, ribbon, ribbon, 3),
    fill(`M${n(x + w / 2)} ${n(y)}Q${n(x + w / 2 + 10)} ${n(y - 10)} ${n(x + w / 2 + 9)} ${n(y - 2)}Z`, ribbon, ribbon, 3),
  ];
}

const pines: Shape[] = [...pine(30, 104, 0.62, false), ...pine(72, 108, 0.95, true), ...present(40, 90, 22, 18, '#4AA3EE', '#F5C518'), ...present(4, 96, 18, 13, '#E53935', '#FFFFFF')];

const holly: Shape[] = [
  fill('M40 30Q24 10 4 18Q14 22 10 30Q20 30 18 38Q30 34 40 30Z', '#3E9B5A', '#2E7A45', 2),
  fill('M40 30Q56 10 76 18Q66 22 70 30Q60 30 62 38Q50 34 40 30Z', '#3E9B5A', '#2E7A45', 2),
  line('M38 29Q24 22 10 21M42 29Q56 22 70 21', '#2E7A45', 1.5),
  fill(circle(33, 35, 7), '#E53935', '#B71C1C', 1.5),
  fill(circle(47, 35, 7), '#E53935', '#B71C1C', 1.5),
  fill(circle(40, 44, 7), '#E53935', '#B71C1C', 1.5),
  fill(circle(31, 33, 2), '#FFFFFF'),
  fill(circle(45, 33, 2), '#FFFFFF'),
  fill(circle(38, 42, 2), '#FFFFFF'),
];

const years = (from: number, to: number) => Array.from({ length: to - from + 1 }, (_, i) => from + i);

const christmas: SeasonT = {
  schemaVersion: 1,
  id: 'christmas',
  version: 1,
  name: 'Christmas: Snowy Meadow',
  dates: years(2026, 2035).map((y) => ({ from: `${y}-12-01`, to: `${y + 1}-01-02` })),
  sky: ['#CFE8FF', '#F4FAFF'],
  hills: ['#EEF6FF', '#FFFFFF'],
  hillLine: SNOW_LINE,
  keep: ['sun', 'clouds', 'birds'],
  art: [
    { at: 'top-left', x: 4.75, y: 1.6, size: 12.5, viewBox: [100, 72], shapes: santaHat, behind: false, sky: false },
    { at: 'bottom-left', x: 11, y: 0.5, size: 9.5, viewBox: [70, 110], shapes: snowman, behind: false, sky: false },
    { at: 'bottom-right', x: 1, y: 0, size: 17, viewBox: [110, 110], shapes: pines, behind: false, sky: false },
  ],
  effect: 'snow',
  titleArt: { viewBox: [80, 54], shapes: holly },
};

// ---------- Chinese New Year: Lantern Sky ----------

function lantern(cx: number, cy: number, s: number, string: number): Shape[] {
  return [
    line(`M${n(cx)} ${n(cy - 12 * s - string)}V${n(cy - 12 * s)}`, '#B23A2E', 2),
    fill(rrect(cx - 7 * s, cy - 15 * s, 14 * s, 4.5 * s, 1.2 * s), '#F5B82E', '#D99A1A', 1),
    fill(ellipse(cx, cy, 14 * s, 12 * s), '#E53935', '#C62828', 1.5),
    line(`M${n(cx - 6 * s)} ${n(cy - 11 * s)}Q${n(cx - 11 * s)} ${n(cy)} ${n(cx - 6 * s)} ${n(cy + 11 * s)}M${n(cx + 6 * s)} ${n(cy - 11 * s)}Q${n(cx + 11 * s)} ${n(cy)} ${n(cx + 6 * s)} ${n(cy + 11 * s)}M${n(cx)} ${n(cy - 12 * s)}V${n(cy + 12 * s)}`, '#C62828', 1.4),
    fill(rrect(cx - 7 * s, cy + 10.5 * s, 14 * s, 4.5 * s, 1.2 * s), '#F5B82E', '#D99A1A', 1),
    fill(`M${n(cx - 2.5 * s)} ${n(cy + 15 * s)}H${n(cx + 2.5 * s)}L${n(cx + 4 * s)} ${n(cy + 25 * s)}H${n(cx - 4 * s)}Z`, '#F5B82E'),
  ];
}

const lanternsLeft: Shape[] = [...lantern(14, 34, 0.9, 12), ...lantern(38, 74, 1.1, 48), ...lantern(60, 26, 0.75, 8)];

function blossom(cx: number, cy: number, r: number): Shape[] {
  const petals = Array.from({ length: 5 }, (_, i) => {
    const a = -Math.PI / 2 + (i * 2 * Math.PI) / 5;
    return fill(circle(cx + Math.cos(a) * r * 0.62, cy + Math.sin(a) * r * 0.62, r * 0.55), '#F7A6C4', '#E584A8', 1);
  });
  return [...petals, fill(circle(cx, cy, r * 0.32), '#F5B82E')];
}

const plumBranch: Shape[] = [
  line('M0 84Q40 80 70 60Q92 46 136 40M52 70Q62 88 86 92M84 52Q92 30 112 20', '#7A4B33', 5),
  ...blossom(28, 78, 9),
  ...blossom(62, 62, 10),
  ...blossom(96, 47, 9),
  ...blossom(128, 40, 8),
  ...blossom(84, 90, 8),
  ...blossom(108, 22, 8),
  fill(circle(46, 72, 3.5), '#E5689A'),
  fill(circle(116, 43, 3.5), '#E5689A'),
  fill(circle(97, 30, 3), '#E5689A'),
];

const mandarinTree: Shape[] = [
  fill('M14 66H56L50 90H20Z', '#E53935', '#C62828', 1.5),
  fill(rrect(12, 62, 46, 8, 3), '#F5B82E', '#D99A1A', 1),
  fill(rrect(32, 46, 6, 18, 2), '#7A4B33'),
  fill(circle(35, 30, 26), '#4F9A45'),
  fill(circle(20, 36, 14), '#5FAE4E'),
  fill(circle(50, 34, 14), '#5FAE4E'),
  fill(circle(35, 16, 13), '#5FAE4E'),
  ...([
    [22, 30],
    [44, 22],
    [36, 40],
    [52, 40],
    [28, 14],
    [16, 44],
  ] as const).flatMap(([x, y]) => [fill(circle(x, y, 5.2), '#F7931E', '#E07B12', 1), fill(circle(x - 1.6, y - 1.6, 1.3), '#FFD08A')]),
];

const titleLantern: Shape[] = lantern(20, 26, 1.15, 10).map((s, i) => (i === 0 ? { ...s, d: 'M20 0V12' } : s));

const lunarNewYear: SeasonT = {
  schemaVersion: 1,
  id: 'lunar-new-year',
  version: 1,
  name: 'Chinese New Year: Lantern Sky',
  // From three days before New Year to the Lantern Festival (the 15th day). Later years come as downloads.
  dates: [
    { from: '2027-02-03', to: '2027-02-20' },
    { from: '2028-01-23', to: '2028-02-09' },
    { from: '2029-02-10', to: '2029-02-27' },
    { from: '2030-01-31', to: '2030-02-17' },
  ],
  sky: ['#FFD9B3', '#FFF4E2'],
  hills: ['#F7DDB0', '#F2C988'],
  keep: ['clouds'],
  // Lanterns only on the left: the top-right corner holds the music and settings buttons, and the title wears one.
  art: [
    { at: 'top-left', x: 1.5, y: 0, size: 15, viewBox: [74, 104], shapes: lanternsLeft, behind: false, sky: true },
    { at: 'bottom-left', x: 0, y: 1, size: 30, viewBox: [140, 98], shapes: plumBranch, behind: false, sky: false },
    { at: 'bottom-right', x: 3, y: 1, size: 15, viewBox: [70, 92], shapes: mandarinTree, behind: false, sky: false },
  ],
  effect: 'lanterns',
  titleArt: { viewBox: [40, 56], shapes: titleLantern },
};

// ---------- Halloween: Pumpkin Patch ----------

function pumpkin(cx: number, cy: number, rx: number, ry: number, face: boolean): Shape[] {
  const edge = '#D9731A';
  const shapes: Shape[] = [
    fill(`M${n(cx - 2)} ${n(cy - ry + 2)}Q${n(cx - 3)} ${n(cy - ry - 8)} ${n(cx + 4)} ${n(cy - ry - 12)}L${n(cx + 6)} ${n(cy - ry - 8)}Q${n(cx + 2)} ${n(cy - ry - 6)} ${n(cx + 3)} ${n(cy - ry + 2)}Z`, '#5E8C3A', '#4A7330', 1.5),
    fill(ellipse(cx - rx * 0.45, cy, rx * 0.6, ry), '#F28C28', edge, 2),
    fill(ellipse(cx + rx * 0.45, cy, rx * 0.6, ry), '#F28C28', edge, 2),
    fill(ellipse(cx, cy, rx * 0.5, ry * 1.02), '#F9A23B', edge, 2),
  ];
  if (face) {
    const e = rx * 0.09;
    shapes.push(
      fill(circle(cx - rx * 0.28, cy - ry * 0.15, e), '#5B3A1E'),
      fill(circle(cx + rx * 0.28, cy - ry * 0.15, e), '#5B3A1E'),
      fill(circle(cx - rx * 0.28 + e * 0.35, cy - ry * 0.15 - e * 0.35, e * 0.35), '#FFFFFF'),
      fill(circle(cx + rx * 0.28 + e * 0.35, cy - ry * 0.15 - e * 0.35, e * 0.35), '#FFFFFF'),
      fill(ellipse(cx - rx * 0.5, cy + ry * 0.12, rx * 0.12, ry * 0.08), '#F4685A'),
      fill(ellipse(cx + rx * 0.5, cy + ry * 0.12, rx * 0.12, ry * 0.08), '#F4685A'),
      line(`M${n(cx - rx * 0.22)} ${n(cy + ry * 0.18)}Q${n(cx)} ${n(cy + ry * 0.45)} ${n(cx + rx * 0.22)} ${n(cy + ry * 0.18)}`, '#5B3A1E', rx * 0.06),
    );
  }
  return shapes;
}

const pumpkinsLeft: Shape[] = [
  line('M8 66Q30 56 50 64Q70 72 96 60Q104 56 102 50', '#5E8C3A', 3),
  fill('M96 56Q106 44 112 52Q104 58 96 56Z', '#6CC04A'),
  ...pumpkin(36, 42, 30, 24, true),
  ...pumpkin(86, 56, 16, 12, false),
];
const pumpkinsRight: Shape[] = [
  line('M4 72Q30 62 54 70Q80 78 116 70', '#5E8C3A', 3),
  fill('M20 64Q10 52 4 60Q12 66 20 64Z', '#6CC04A'),
  ...pumpkin(28, 60, 18, 14, true),
  ...pumpkin(80, 46, 34, 28, true),
];
const titlePumpkin: Shape[] = pumpkin(30, 32, 24, 19, true);

const halloween: SeasonT = {
  schemaVersion: 1,
  id: 'halloween',
  version: 1,
  name: 'Halloween: Pumpkin Patch',
  dates: years(2026, 2035).map((y) => ({ from: `${y}-10-15`, to: `${y}-11-01` })),
  sky: ['#FFD9A8', '#FFF1DA'],
  hills: ['#E9D69A', '#CDBB6F'],
  keep: ['sun', 'clouds'],
  art: [
    { at: 'bottom-left', x: 1, y: 0.5, size: 24, viewBox: [116, 80], shapes: pumpkinsLeft, behind: false, sky: false },
    { at: 'bottom-right', x: 1, y: 0.5, size: 27, viewBox: [120, 82], shapes: pumpkinsRight, behind: false, sky: false },
  ],
  effect: 'bats',
  titleArt: { viewBox: [60, 56], shapes: titlePumpkin },
};

const OUT = join(__dirname, '../../content/seasons');
for (const season of [christmas, lunarNewYear, halloween]) {
  const checked = Season.parse(season);
  writeFileSync(join(OUT, `${season.id}.json`), JSON.stringify(checked, null, 1) + '\n');
  console.log(`Wrote content/seasons/${season.id}.json (${season.art.length} pieces of art, ${season.dates.length} date windows)`);
}
