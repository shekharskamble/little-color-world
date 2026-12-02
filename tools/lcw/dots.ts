// Dot to Dot authoring (docs/UX.md "Dot to Dot").
//   npm run lcw -- dots add <numberItemId> [count]   traces the picture's outer edge, picks about `count` dots (default
//                                                    14) and saves the item to content/dots.json
//   npm run lcw -- dots redo                         re-traces every item (after a page's artwork changes)
//   npm run lcw -- dots validate                     checks every item against its page
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';

import { DotsItem } from '../../src/content/schema/dots';
import { NumberItem } from '../../src/content/schema/number';
import { ColoringPage } from '../../src/content/schema/page';
import { MIN_DOT_GAP, validateDotsItem } from '../../src/content/schema/validateDotsItem';
import { prepareRegions } from '../../src/engine/coloring/hitTest';
import { silhouette, simplifyClosed } from '../../src/engine/dots/dots';

const ROOT = resolve(__dirname, '../..');
const ITEMS_FILE = join(ROOT, 'content/dots.json');

export class DotsUsageError extends Error {}

export function dotsCommand(command: string | undefined, args: string[]): number {
  switch (command) {
    case 'add':
      return add(required(args[0], 'Color by Number item id'), args[1] ? Number(args[1]) : 14);
    case 'redo':
      return redo();
    case 'validate':
      return validateAll();
    default:
      throw new DotsUsageError('Unknown dots command (add, redo, validate)');
  }
}

function required(v: string | undefined, what: string): string {
  if (!v) throw new DotsUsageError(`Missing ${what}`);
  return v;
}

function loadPage(pageId: string): ColoringPage {
  const file = join(ROOT, 'content/pages', `${pageId}.json`);
  if (!existsSync(file)) throw new DotsUsageError(`No page ${pageId}`);
  return ColoringPage.parse(JSON.parse(readFileSync(file, 'utf8')));
}

function loadItems(): DotsItem[] {
  if (!existsSync(ITEMS_FILE)) return [];
  return (JSON.parse(readFileSync(ITEMS_FILE, 'utf8')) as unknown[]).map((raw) => DotsItem.parse(raw));
}

function numberItem(id: string): NumberItem {
  const all = (JSON.parse(readFileSync(join(ROOT, 'content/numbers.json'), 'utf8')) as unknown[]).map((raw) => NumberItem.parse(raw));
  const item = all.find((i) => i.id === id);
  if (!item) throw new DotsUsageError(`No Color by Number item ${id}`);
  return item;
}

/** Traces the page and picks the dots, rounded to 0.1 page units. A gap a little over the minimum keeps validation happy after rounding. */
function trace(page: ColoringPage, count: number): [number, number][] {
  const [, , w, h] = page.viewBox;
  const round = (v: number) => Math.round(v * 10) / 10;
  return simplifyClosed(silhouette(prepareRegions(page), w, h), count, MIN_DOT_GAP + 10).map((p) => [round(p.x), round(p.y)]);
}

function save(items: DotsItem[]): void {
  writeFileSync(ITEMS_FILE, `${JSON.stringify([...items].sort((a, b) => a.order - b.order), null, 1)}\n`);
}

function add(numberItemId: string, count: number): number {
  if (!Number.isInteger(count) || count < 6 || count > 24) throw new DotsUsageError('count must be 6–24');
  const source = numberItem(numberItemId);
  const page = loadPage(source.pageId);
  const items = loadItems();
  const id = numberItemId.replace(/^number-/, 'dots-');
  const previous = items.find((i) => i.id === id);
  const input = {
    schemaVersion: 1,
    id,
    version: (previous?.version ?? 0) + 1,
    order: previous?.order ?? Math.max(0, ...items.map((i) => i.order)) + 1,
    numberItemId,
    pageId: page.id,
    pageVersion: page.version,
    dots: trace(page, count),
  };
  const result = validateDotsItem(input, page);
  for (const i of result.issues) console.log(`  ${i.severity.padEnd(7)} ${i.path}: ${i.message}`);
  if (!result.ok) return 1;
  save([...items.filter((i) => i.id !== id), result.item]);
  console.log(`Saved ${id} (version ${result.item.version}, ${result.item.dots.length} dots) to content/dots.json`);
  return 0;
}

/** Re-traces every item from its page as it is now, with the same number of dots; a changed item gets a new version. */
function redo(): number {
  const items = loadItems().map((item) => {
    const page = loadPage(item.pageId);
    const dots = trace(page, item.dots.length);
    const same = JSON.stringify(dots) === JSON.stringify(item.dots) && page.version === item.pageVersion;
    return same ? item : { ...item, version: item.version + 1, pageVersion: page.version, dots };
  });
  save(items);
  return validateAll();
}

function validateAll(): number {
  let bad = 0;
  for (const item of loadItems()) {
    const result = validateDotsItem(item, loadPage(item.pageId));
    for (const i of result.issues) console.log(`  ${i.severity.padEnd(7)} ${i.path}: ${i.message}`);
    console.log(`${result.ok ? '✓' : '✗'} ${item.id}`);
    if (!result.ok) bad++;
  }
  return bad ? 1 : 0;
}
