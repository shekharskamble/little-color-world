import { dist } from '../../engine/geometry/path';
import { DotsItem } from './dots';
import type { ColoringPage } from './page';
import type { Issue } from './validatePage';

/** No two dots closer than this (page units): each needs room for a finger and its number. */
export const MIN_DOT_GAP = 60;

export type DotsValidationResult = { ok: true; item: DotsItem; issues: Issue[] } | { ok: false; issues: Issue[] };

/** Schema checks for a Dot to Dot item, and with `page` the checks against it: same artwork version, dots on the page. */
export function validateDotsItem(input: unknown, page?: ColoringPage): DotsValidationResult {
  const parsed = DotsItem.safeParse(input);
  if (!parsed.success) {
    return { ok: false, issues: parsed.error.issues.map((i) => ({ severity: 'error', path: i.path.join('.'), message: i.message })) };
  }
  const item = parsed.data;
  const issues: Issue[] = [];
  const error = (path: string, message: string) => issues.push({ severity: 'error', path, message });
  const pts = item.dots.map(([x, y]) => ({ x, y }));
  pts.forEach((p, i) => {
    const q = pts[(i + 1) % pts.length]!;
    if (dist(p, q) < MIN_DOT_GAP) error(`dots.${i}`, `Dots ${i + 1} and ${((i + 1) % pts.length) + 1} are closer than ${MIN_DOT_GAP}`);
  });
  if (page) {
    if (page.id !== item.pageId) error('pageId', `Expected page ${item.pageId}, got ${page.id}`);
    // Traced from other artwork: re-run `npm run lcw -- dots add` for it.
    if (page.version !== item.pageVersion) error('pageVersion', `Dots were traced from version ${item.pageVersion}; the page is version ${page.version}`);
    const [, , w, h] = page.viewBox;
    pts.forEach((p, i) => {
      if (p.x < 0 || p.y < 0 || p.x > w || p.y > h) error(`dots.${i}`, `Dot ${i + 1} is off the page`);
    });
  }
  return issues.some((i) => i.severity === 'error') ? { ok: false, issues } : { ok: true, item, issues };
}
