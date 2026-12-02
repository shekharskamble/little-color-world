import { colourableIds, labelPoints, MIN_LABEL_RADIUS } from '../../engine/colorByNumber/colorByNumber';
import { prepareRegions } from '../../engine/coloring/hitTest';
import { NumberItem } from './number';
import type { ColoringPage } from './page';
import type { Issue } from './validatePage';

export type NumberValidationResult = { ok: true; item: NumberItem; issues: Issue[] } | { ok: false; issues: Issue[] };

/**
 * Schema checks for a Color by Number item, and with `page` (its coloring page) the checks against it: every colourable
 * part is numbered or preset (not both), every number has a palette colour and every colour is used, and every numbered
 * part has room for its number.
 */
export function validateNumberItem(input: unknown, page?: ColoringPage): NumberValidationResult {
  const parsed = NumberItem.safeParse(input);
  if (!parsed.success) {
    return { ok: false, issues: parsed.error.issues.map((i) => ({ severity: 'error', path: i.path.join('.'), message: i.message })) };
  }
  const item = parsed.data;
  const issues: Issue[] = [];
  const error = (path: string, message: string) => issues.push({ severity: 'error', path, message });

  const used = new Set(Object.values(item.parts));
  Object.entries(item.parts).forEach(([id, n]) => {
    if (n > item.palette.length) error(`parts.${id}`, `Number ${n} has no palette colour (palette has ${item.palette.length})`);
  });
  item.palette.forEach((_, i) => {
    if (!used.has(i + 1)) error(`palette.${i}`, `Number ${i + 1} is not used by any part`);
  });
  if (new Set(item.palette.map((c) => c.toLowerCase())).size !== item.palette.length) error('palette', 'Colours repeat');

  if (page) {
    if (page.id !== item.pageId) error('pageId', `Expected page ${item.pageId}, got ${page.id}`);
    const colourable = new Set(colourableIds(page));
    for (const id of [...Object.keys(item.parts), ...Object.keys(item.preset)]) {
      if (!colourable.has(id)) error(id, `"${id}" is not a colourable part of ${page.id}`);
    }
    for (const id of colourable) {
      const numbered = item.parts[id] !== undefined;
      const preset = item.preset[id] !== undefined;
      if (numbered && preset) error(id, `"${id}" is both numbered and preset`);
      if (!numbered && !preset) error(id, `"${id}" has no number and no preset colour`);
    }
    const computed = labelPoints(prepareRegions(page), item);
    for (const [id, label] of computed) {
      if (label.r < MIN_LABEL_RADIUS) {
        error(`parts.${id}`, `"${id}" is too small for a number (room ${label.r.toFixed(1)} < ${MIN_LABEL_RADIUS}); preset it instead`);
      }
      // The saved spot must be where the shapes put it now (run `npm run lcw -- number labels` after a page changes).
      const saved = item.labels[id];
      if (!saved || Math.abs(saved[0] - label.x) > 1 || Math.abs(saved[1] - label.y) > 1 || Math.abs(saved[2] - label.r) > 1) {
        error(`labels.${id}`, `Number spot for "${id}" is missing or out of date`);
      }
    }
    for (const id of Object.keys(item.labels)) {
      if (item.parts[id] === undefined) error(`labels.${id}`, `"${id}" has a number spot but no number`);
    }
  }
  return issues.some((i) => i.severity === 'error') ? { ok: false, issues } : { ok: true, item, issues };
}
