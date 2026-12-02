import { colourableIds } from '../../engine/colorByNumber/colorByNumber';
import type { ColoringPage } from './page';
import { RevealItem } from './reveal';
import type { Issue } from './validatePage';

export type RevealValidationResult = { ok: true; item: RevealItem; issues: Issue[] } | { ok: false; issues: Issue[] };

/** Schema checks for a Magic Reveal item, and with `page` that every colourable part has a colour and nothing else does. */
export function validateRevealItem(input: unknown, page?: ColoringPage): RevealValidationResult {
  const parsed = RevealItem.safeParse(input);
  if (!parsed.success) {
    return { ok: false, issues: parsed.error.issues.map((i) => ({ severity: 'error', path: i.path.join('.'), message: i.message })) };
  }
  const item = parsed.data;
  const issues: Issue[] = [];
  if (page) {
    if (page.id !== item.pageId) issues.push({ severity: 'error', path: 'pageId', message: `Expected page ${item.pageId}, got ${page.id}` });
    const colourable = new Set(colourableIds(page));
    for (const id of colourable) {
      if (!item.fills[id]) issues.push({ severity: 'error', path: `fills.${id}`, message: `"${id}" has no colour` });
    }
    for (const id of Object.keys(item.fills)) {
      if (!colourable.has(id)) issues.push({ severity: 'error', path: `fills.${id}`, message: `"${id}" is not a colourable part of ${page.id}` });
    }
  }
  return issues.length ? { ok: false, issues } : { ok: true, item, issues };
}
