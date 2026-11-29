// Picture tracing authoring (docs/UX.md "Trace").
//   npm run lcw -- trace add <pageId...>   traces each picture's outer outline into 2–5 strokes and saves it to
//                                          content/trace.json (set "pictures")
//   npm run lcw -- trace redo              re-traces every picture (after a page's artwork changes)
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';

import { ColoringPage } from '../../src/content/schema/page';
import { TraceItem } from '../../src/content/schema/trace';
import { validateTrace } from '../../src/content/schema/validateTrace';
import { prepareRegions } from '../../src/engine/coloring/hitTest';
import { silhouette, simplifyClosed } from '../../src/engine/dots/dots';
import { dist } from '../../src/engine/geometry/path';
import { smoothClosed, splitClosed, strokeCount, strokeToPath } from '../../src/engine/tracing/pictureStrokes';

const ROOT = resolve(__dirname, '../..');
const ITEMS_FILE = join(ROOT, 'content/trace.json');
/** Outline points kept before smoothing: enough for the shape, few enough for a light file. */
const OUTLINE_POINTS = 120;

export class TraceUsageError extends Error {}

export function traceCommand(command: string | undefined, args: string[]): number {
  switch (command) {
    case 'add':
      if (args.length === 0) throw new TraceUsageError('Missing page id');
      return add(args);
    case 'redo':
      return add(loadItems().filter((i) => i.set === 'pictures').map((i) => i.colorPageId));
    default:
      throw new TraceUsageError('Unknown trace command (add, redo)');
  }
}

function loadPage(pageId: string): ColoringPage {
  const file = join(ROOT, 'content/pages', `${pageId}.json`);
  if (!existsSync(file)) throw new TraceUsageError(`No page ${pageId}`);
  return ColoringPage.parse(JSON.parse(readFileSync(file, 'utf8')));
}

function loadItems(): TraceItem[] {
  return (JSON.parse(readFileSync(ITEMS_FILE, 'utf8')) as unknown[]).map((raw) => TraceItem.parse(raw));
}

function strokes(page: ColoringPage): { d: string }[] {
  const [, , w, h] = page.viewBox;
  const ring = smoothClosed(simplifyClosed(silhouette(prepareRegions(page), w, h), OUTLINE_POINTS), 2);
  const length = ring.reduce((s, p, i) => s + dist(p, ring[(i + 1) % ring.length]!), 0);
  return splitClosed(ring, strokeCount(length)).map((s) => ({ d: strokeToPath(s) }));
}

function add(pageIds: string[]): number {
  let items = loadItems();
  let bad = 0;
  for (const pageId of pageIds) {
    const page = loadPage(pageId);
    const id = `trace-picture-${pageId}`;
    const previous = items.find((i) => i.id === id);
    const next = {
      schemaVersion: 1,
      id,
      version: previous?.version ?? 1,
      set: 'pictures',
      order: previous?.order ?? Math.max(0, ...items.filter((i) => i.set === 'pictures').map((i) => i.order)) + 1,
      title: page.title,
      viewBox: page.viewBox,
      strokes: strokes(page),
      guides: [],
      colorPageId: page.id,
    };
    const changed = previous && JSON.stringify(previous.strokes) !== JSON.stringify(next.strokes);
    if (changed) next.version = previous.version + 1;
    const result = validateTrace(next, page);
    for (const i of result.issues) console.log(`  ${i.severity.padEnd(7)} ${i.path}: ${i.message}`);
    if (!result.ok) {
      console.log(`✗ ${id}`);
      bad++;
      continue;
    }
    items = [...items.filter((i) => i.id !== id), result.item];
    console.log(`✓ ${id} (${result.item.strokes.length} strokes)`);
  }
  writeFileSync(ITEMS_FILE, `${JSON.stringify(items, null, 2)}\n`);
  return bad ? 1 : 0;
}
