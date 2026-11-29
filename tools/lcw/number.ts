// Color by Number authoring (docs/UX.md "Color by Number", docs/ROADMAP.md 4.CN2).
//   npm run lcw -- number pick <pageId>     writes art/number-picker/<pageId>.html: click parts to pick their colours
//   npm run lcw -- number add <file.json>   checks an item (from the picker's Copy button) and saves it to content/numbers.json
//   npm run lcw -- number validate          checks every item in content/numbers.json against its page
//   npm run lcw -- number labels           re-saves every item's number spots (after a page's artwork changes)
//   npm run lcw -- number candidates        lists pictures that suit Color by Number (5–15 parts big enough for a number)
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';

import { labelPoints, labelsToSave, MIN_LABEL_RADIUS } from '../../src/engine/colorByNumber/colorByNumber';
import { prepareRegions } from '../../src/engine/coloring/hitTest';
import { NumberItem } from '../../src/content/schema/number';
import { ColoringPage, Theme } from '../../src/content/schema/page';
import { validateNumberItem } from '../../src/content/schema/validateNumberItem';

const ROOT = resolve(__dirname, '../..');
const ITEMS_FILE = join(ROOT, 'content/numbers.json');
const PICKER_DIR = join(ROOT, 'art/number-picker');

export class NumberUsageError extends Error {}

/** Bright, plain colours a child can tell apart; the picker starts with these. */
const STARTER_PALETTE = ['#4CC9F0', '#3DBE6B', '#FFC93C', '#FF6FB1', '#8A5CE6', '#FF8A1F'];

export function numberCommand(command: string | undefined, args: string[]): number {
  switch (command) {
    case 'pick':
      return pick(required(args[0], 'page id'));
    case 'add':
      return add(required(args[0], 'item JSON file'));
    case 'validate':
      return validateAll();
    case 'candidates':
      return candidates();
    case 'labels':
      return relabel();
    default:
      throw new NumberUsageError('Unknown number command (pick, add, validate, candidates, labels)');
  }
}

function required(v: string | undefined, what: string): string {
  if (!v) throw new NumberUsageError(`Missing ${what}`);
  return v;
}

function loadPage(pageId: string): ColoringPage {
  const file = join(ROOT, 'content/pages', `${pageId}.json`);
  if (!existsSync(file)) throw new NumberUsageError(`No page ${pageId}`);
  return ColoringPage.parse(JSON.parse(readFileSync(file, 'utf8')));
}

function loadItems(): NumberItem[] {
  if (!existsSync(ITEMS_FILE)) return [];
  return (JSON.parse(readFileSync(ITEMS_FILE, 'utf8')) as unknown[]).map((raw) => NumberItem.parse(raw));
}

function report(id: string, result: ReturnType<typeof validateNumberItem>): boolean {
  for (const i of result.issues) console.log(`  ${i.severity.padEnd(7)} ${i.path}: ${i.message}`);
  console.log(`${result.ok ? '✓' : '✗'} ${id}`);
  return result.ok;
}

function validateAll(): number {
  const items = loadItems();
  let ok = 0;
  for (const item of items) if (report(item.id, validateNumberItem(item, loadPage(item.pageId)))) ok++;
  console.log(`\n${ok}/${items.length} items valid.`);
  return ok === items.length ? 0 : 1;
}

/** Numbered parts a picture should have: enough to be a game, few enough for a small child. */
const GOOD_PARTS = { min: 5, max: 15 };
/** Parts too small for a number come pre-coloured; more than this and the picture is mostly someone else's colouring. */
const MAX_TINY = 12;

/** Room for a number in every colourable part of `page`. */
function roomPerPart(page: ColoringPage): { numbered: number; tiny: number } {
  const colourable = page.regions.filter((r) => !r.locked);
  const labels = labelPoints(prepareRegions(page), { parts: Object.fromEntries(colourable.map((r) => [r.id, 1])) });
  let numbered = 0;
  for (const l of labels.values()) if (l.r >= MIN_LABEL_RADIUS) numbered++;
  return { numbered, tiny: colourable.length - numbered };
}

function candidates(): number {
  const themes = (JSON.parse(readFileSync(join(ROOT, 'content/themes.json'), 'utf8')) as unknown[]).map((t) => Theme.parse(t));
  const shown = themes.filter((t) => !t.hidden).sort((a, b) => a.order - b.order);
  const done = new Set(loadItems().map((i) => i.pageId));
  const pages = readdirSync(join(ROOT, 'content/pages'))
    .filter((f) => f.endsWith('.json'))
    .map((f) => ColoringPage.parse(JSON.parse(readFileSync(join(ROOT, 'content/pages', f), 'utf8'))));
  let total = 0;
  for (const theme of shown) {
    const rows = pages
      .filter((p) => p.themeId === theme.id)
      .map((p) => ({ p, ...roomPerPart(p) }))
      .filter((r) => r.numbered >= GOOD_PARTS.min && r.numbered <= GOOD_PARTS.max && r.tiny <= MAX_TINY)
      .sort((a, b) => a.tiny - b.tiny || a.numbered - b.numbered);
    if (rows.length === 0) continue;
    console.log(`\n${theme.title} (${rows.length})`);
    for (const r of rows) console.log(`  ${r.p.id.padEnd(34)} ${r.p.title.padEnd(24)} ${String(r.numbered).padStart(2)} numbered, ${String(r.tiny).padStart(2)} tiny${done.has(r.p.id) ? '  (added)' : ''}`);
    total += rows.length;
  }
  console.log(`\n${total} pictures suit Color by Number (${GOOD_PARTS.min}–${GOOD_PARTS.max} parts big enough for a number, at most ${MAX_TINY} tiny ones).`);
  return 0;
}

/** Recomputes every item's number spots in place (no version change: the numbers and colours are the same). */
function relabel(): number {
  const items = loadItems().map((item) => ({ ...item, labels: labelsToSave(labelPoints(prepareRegions(loadPage(item.pageId)), item)) }));
  writeFileSync(ITEMS_FILE, `${JSON.stringify(items, null, 2)}\n`);
  console.log(`Saved number spots for ${items.length} items.`);
  return validateAll();
}

function add(file: string): number {
  const raw = JSON.parse(readFileSync(resolve(file), 'utf8')) as { pageId?: string; id?: string };
  const items = loadItems();
  const previous = items.find((i) => i.id === raw.id);
  // A changed item gets the next version, so saved progress from the old one is not mixed in.
  const page = loadPage(required(raw.pageId, 'pageId in the item'));
  const parts = (raw as { parts?: Record<string, number> }).parts ?? {};
  const input = {
    ...raw,
    version: (previous?.version ?? 0) + 1,
    order: previous?.order ?? Math.max(0, ...items.map((i) => i.order)) + 1,
    labels: labelsToSave(labelPoints(prepareRegions(page), { parts })),
  };
  const result = validateNumberItem(input, page);
  if (!report(raw.id ?? '(no id)', result) || !result.ok) return 1;
  const next = [...items.filter((i) => i.id !== result.item.id), result.item].sort((a, b) => a.order - b.order);
  writeFileSync(ITEMS_FILE, `${JSON.stringify(next, null, 2)}\n`);
  console.log(`Saved ${result.item.id} (version ${result.item.version}) to content/numbers.json`);
  return 0;
}

function pick(pageId: string): number {
  const page = loadPage(pageId);
  const existing = loadItems().find((i) => i.pageId === pageId);
  const colourable = page.regions.filter((r) => !r.locked);
  // Room for a number in every colourable part, as if all were numbered.
  const labels = labelPoints(prepareRegions(page), { parts: Object.fromEntries(colourable.map((r) => [r.id, 1])) });
  const parts = colourable.map((r) => {
    const l = labels.get(r.id)!;
    const n = existing?.parts[r.id];
    const preset = existing?.preset[r.id];
    return { id: r.id, x: l.x, y: l.y, r: l.r, tiny: l.r < MIN_LABEL_RADIUS, n: n ?? null, preset: preset ?? null };
  });
  const data = {
    pageId,
    itemId: existing?.id ?? `number-${pageId.replace(/^[a-z]+-/, '')}`,
    title: page.title,
    viewBox: page.viewBox,
    regions: page.regions.map((r) => ({ id: r.id, d: r.d, rule: r.fillRule, locked: r.locked, fill: r.defaultFill?.type === 'solid' ? r.defaultFill.color : null })),
    outline: page.outline.map((o) => ({ d: o.d, w: o.strokeWidth })),
    outlineColor: page.outlineColor,
    palette: existing?.palette ?? STARTER_PALETTE.slice(0, 4),
    parts,
    minRoom: MIN_LABEL_RADIUS,
  };
  mkdirSync(PICKER_DIR, { recursive: true });
  const out = join(PICKER_DIR, `${pageId}.html`);
  writeFileSync(out, pickerHtml(data));
  console.log(`Open ${out} in a browser. Click a colour, then click parts. Copy the result into a file and run:\n  npm run lcw -- number add <file.json>`);
  return 0;
}

function pickerHtml(data: unknown): string {
  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Color by Number picker</title>
<style>
  body { font-family: -apple-system, system-ui, sans-serif; margin: 16px; background: #FFF8E1; color: #1E1B2E; }
  h1 { font-size: 20px; margin: 0 0 8px; }
  .row { display: flex; gap: 16px; align-items: flex-start; flex-wrap: wrap; }
  .card { background: #fff; border-radius: 16px; padding: 12px; box-shadow: 0 2px 6px #0002; }
  svg { width: min(70vw, 900px); height: auto; display: block; cursor: pointer; }
  .side { display: flex; flex-direction: column; gap: 10px; min-width: 260px; }
  .sw { display: flex; align-items: center; gap: 8px; }
  .sw button.pick { width: 44px; height: 44px; border-radius: 50%; border: 3px solid #fff; box-shadow: 0 0 0 2px #1E1B2E55; font-weight: 900; font-size: 18px; }
  .sw.on button.pick { box-shadow: 0 0 0 4px #1E1B2E; }
  .note { font-size: 13px; opacity: .75; max-width: 320px; }
  textarea { width: 100%; height: 160px; font: 12px ui-monospace, monospace; }
  button { font: inherit; }
  .bad { color: #C62828; font-weight: 700; }
</style></head><body>
<h1 id="title"></h1>
<div class="row">
  <div class="card"><svg id="pic"></svg><p class="note">Click a colour on the right, then click parts of the picture. Parts marked with a small grey dot are too small for a number: they come already coloured in the app.</p></div>
  <div class="side card">
    <div id="palette"></div>
    <div><button id="addColour">+ colour</button> <button id="removeColour">− last colour</button></div>
    <div id="status"></div>
    <button id="copy">Copy result</button>
    <textarea id="out" readonly></textarea>
  </div>
</div>
<script>
const D = ${JSON.stringify(data)};
const NS = 'http://www.w3.org/2000/svg';
const svg = document.getElementById('pic');
svg.setAttribute('viewBox', D.viewBox.join(' '));
document.getElementById('title').textContent = D.title + ' (' + D.pageId + ')';
let palette = D.palette.slice();
let current = 1;
const state = Object.fromEntries(D.parts.map(p => [p.id, p.tiny ? { preset: p.preset ?? '#FFFFFF' } : { n: p.n }]));
const byId = Object.fromEntries(D.parts.map(p => [p.id, p]));
const paths = {};
for (const r of D.regions) {
  const el = document.createElementNS(NS, 'path');
  el.setAttribute('d', r.d); el.setAttribute('fill-rule', r.rule);
  if (r.locked) { el.setAttribute('fill', r.fill ?? D.outlineColor); el.style.pointerEvents = 'none'; }
  else el.addEventListener('click', () => assign(r.id));
  svg.appendChild(el); paths[r.id] = el;
}
for (const o of D.outline) {
  const el = document.createElementNS(NS, 'path');
  el.setAttribute('d', o.d); el.setAttribute('fill', 'none'); el.setAttribute('stroke', D.outlineColor);
  el.setAttribute('stroke-width', o.w); el.setAttribute('stroke-linecap', 'round'); el.setAttribute('stroke-linejoin', 'round');
  el.style.pointerEvents = 'none'; svg.appendChild(el);
}
const labels = document.createElementNS(NS, 'g'); labels.style.pointerEvents = 'none'; svg.appendChild(labels);
function assign(id) {
  const s = state[id];
  if (byId[id].tiny) s.preset = palette[current - 1]; else s.n = current;
  draw();
}
function light(hex) { const n = parseInt(hex.slice(1), 16); return ((n >> 16) * 299 + ((n >> 8) & 255) * 587 + (n & 255) * 114) / 1000 > 170; }
function draw() {
  for (const p of D.parts) {
    const s = state[p.id];
    const colour = p.tiny ? s.preset : (s.n ? palette[s.n - 1] : null);
    paths[p.id].setAttribute('fill', colour ?? '#FFFFFF');
  }
  labels.innerHTML = '';
  for (const p of D.parts) {
    const s = state[p.id];
    const c = document.createElementNS(NS, 'circle');
    c.setAttribute('cx', p.x); c.setAttribute('cy', p.y);
    if (p.tiny) { c.setAttribute('r', 5); c.setAttribute('fill', '#9E9E9E'); labels.appendChild(c); continue; }
    if (!s.n) continue;
    // Plain numbers, the size the app draws them (numberSize).
    const t = document.createElementNS(NS, 'text');
    t.setAttribute('x', p.x); t.setAttribute('y', p.y); t.setAttribute('text-anchor', 'middle'); t.setAttribute('dominant-baseline', 'central');
    t.setAttribute('font-size', Math.min(32, p.r * 1.6)); t.setAttribute('font-weight', 900); t.setAttribute('font-family', 'Helvetica, Arial, sans-serif');
    t.setAttribute('fill', '#2A2733'); t.setAttribute('stroke', '#FFFFFF'); t.setAttribute('stroke-width', 4); t.setAttribute('paint-order', 'stroke'); t.textContent = s.n;
    labels.appendChild(t);
  }
  const pal = document.getElementById('palette'); pal.innerHTML = '';
  palette.forEach((hex, i) => {
    const row = document.createElement('div'); row.className = 'sw' + (i + 1 === current ? ' on' : '');
    const b = document.createElement('button'); b.className = 'pick'; b.style.background = hex; b.style.color = light(hex) ? '#1E1B2E' : '#fff';
    b.textContent = i + 1; b.onclick = () => { current = i + 1; draw(); };
    const inp = document.createElement('input'); inp.type = 'color'; inp.value = hex;
    inp.oninput = () => { palette[i] = inp.value.toUpperCase(); draw(); };
    row.append(b, inp); pal.appendChild(row);
  });
  const missing = D.parts.filter(p => !p.tiny && !state[p.id].n).length;
  const used = new Set(D.parts.filter(p => !p.tiny).map(p => state[p.id].n));
  const unused = palette.map((_, i) => i + 1).filter(n => !used.has(n));
  const st = document.getElementById('status');
  st.innerHTML = missing ? '<span class="bad">' + missing + ' part(s) still need a number</span>' : unused.length ? '<span class="bad">Colour ' + unused.join(', ') + ' is not used</span>' : 'Ready: every part has a colour.';
  const item = {
    schemaVersion: 1, id: D.itemId, version: 1, order: 0, pageId: D.pageId, palette: palette.map(c => c.toUpperCase()),
    parts: Object.fromEntries(D.parts.filter(p => !p.tiny && state[p.id].n).map(p => [p.id, state[p.id].n])),
    preset: Object.fromEntries(D.parts.filter(p => p.tiny).map(p => [p.id, state[p.id].preset.toUpperCase()])),
  };
  document.getElementById('out').value = JSON.stringify(item, null, 2);
}
document.getElementById('addColour').onclick = () => { if (palette.length < 6) { palette.push(['#4CC9F0','#3DBE6B','#FFC93C','#FF6FB1','#8A5CE6','#FF8A1F'][palette.length]); draw(); } };
document.getElementById('removeColour').onclick = () => {
  if (palette.length <= 2) return;
  const gone = palette.length; palette.pop();
  for (const id in state) if (state[id].n === gone) state[id].n = null;
  if (current > palette.length) current = palette.length; draw();
};
document.getElementById('copy').onclick = () => { const t = document.getElementById('out'); t.select(); navigator.clipboard?.writeText(t.value); };
draw();
</script></body></html>
`;
}
