import { PACK_MODES, type PackMode, type PackModes } from '../../content/schema/pack';
import type { ColoringPage } from '../../content/schema/page';
import { validateDotsItem } from '../../content/schema/validateDotsItem';
import { validateNumberItem } from '../../content/schema/validateNumberItem';
import type { Issue } from '../../content/schema/validatePage';
import { validateRevealItem } from '../../content/schema/validateRevealItem';
import { validateTrace } from '../../content/schema/validateTrace';
import { ContentError } from './verify';

export type ModeContext = {
  /** A page by id: one in this pack, or one the app already has. */
  page: (id: string) => ColoringPage | null;
  /** Activity entry ids already in use (bundled or another pack), by mode. */
  taken: Readonly<Record<PackMode, ReadonlySet<string>>>;
  /** Whether a Color by Number entry exists outside this pack (Dot to Dot pictures name one). */
  numberItemExists: (id: string) => boolean;
};

/**
 * Checks a pack's activity entries exactly as `npm test` checks the bundled ones: each must point at a real page and
 * pass its activity's own check against that page (number spots inside their parts, dots on the page, strokes on the
 * outline, colours for real parts). Throws on the first problem, so a pack is installed whole or not at all.
 */
export function checkModes(modes: PackModes, ctx: ModeContext): void {
  for (const mode of PACK_MODES) {
    const ids = new Set<string>();
    for (const item of modes[mode]) {
      const where = `${mode}/${item.id}`;
      if (ids.has(item.id) || ctx.taken[mode].has(item.id)) throw new ContentError(`${where}: id already in use`);
      ids.add(item.id);
      const pageId = 'colorPageId' in item ? item.colorPageId : item.pageId;
      const page = ctx.page(pageId);
      if (!page) throw new ContentError(`${where}: no page ${pageId}`);
      const result = check(mode, item, page);
      if (!result.ok) throw new ContentError(`${where}: ${firstError(result.issues)}`);
    }
  }
  const packNumbers = new Set(modes.numbers.map((i) => i.id));
  for (const item of modes.dots) {
    if (!packNumbers.has(item.numberItemId) && !ctx.numberItemExists(item.numberItemId)) {
      throw new ContentError(`dots/${item.id}: no Color by Number picture ${item.numberItemId}`);
    }
  }
}

function check(mode: PackMode, item: unknown, page: ColoringPage): { ok: boolean; issues: Issue[] } {
  switch (mode) {
    case 'numbers':
      return validateNumberItem(item, page);
    case 'dots':
      return validateDotsItem(item, page);
    case 'reveal':
    case 'puzzle':
      return validateRevealItem(item, page);
    case 'trace':
      return validateTrace(item, page);
  }
}

function firstError(issues: readonly Issue[]): string {
  const e = issues.find((i) => i.severity === 'error');
  return e ? `${e.path ? `${e.path}: ` : ''}${e.message}` : 'invalid';
}

/** `<mode>:<id>` keys for the NEW badges table. */
export function itemKeys(modes: PackModes | undefined): string[] {
  return modes ? PACK_MODES.flatMap((m) => modes[m].map((i) => `${m}:${i.id}`)) : [];
}
