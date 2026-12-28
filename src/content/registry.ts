import dotsJson from '../../content/dots.json';
import numbersJson from '../../content/numbers.json';
import puzzleJson from '../../content/puzzle.json';
import remoteJson from '../../content/remote.json';
import revealJson from '../../content/reveal.json';
import themesJson from '../../content/themes.json';
import traceJson from '../../content/trace.json';
import { BUNDLED_PAGES } from './bundledPages';
import { PACK_MODES, type PackMode, type PackModes } from './schema/pack';
import { ColoringPage, Theme } from './schema/page';

/**
 * Content registry: bundled pages plus downloaded packs (docs/CONTENT_DELIVERY.md). `BUNDLED_PAGES` is generated from
 * content/pages by `npm run lcw -- index` (run automatically by `page import`). Pages are schema-checked on first
 * access; a page that fails is excluded rather than crashing the app.
 *
 * Bundled pages get the schema check only (it also applies defaults). The full geometry check (`validatePage`) took
 * about 1.5 s for all pages on a Mac, far more on an iPad, the first time a theme opened (owner report 2026-11-03).
 * It already runs on every bundled page at import (`lcw page validate`) and in `npm test` (validatePage.test.ts), so a
 * bundled page that fails it never ships. Downloaded pages get the full check before they are installed.
 *
 * Themes listed in content/remote.json ship over the CDN only: their entry stays in themes.json (the pack builder
 * reads it) but the bundled catalog leaves them out until a pack brings them.
 */
const remoteThemeIds = new Set<string>(remoteJson.themes);
/** Activity entries (`<mode>:<id>`) for bundled pages that ship over the CDN only. */
const remoteItemKeys = new Set<string>((remoteJson as { items?: string[] }).items ?? []);

/**
 * Whether a bundled activity entry (content/numbers.json and the like) belongs in the app: its page is bundled and it
 * is not listed as CDN-only. Entries for CDN-only pictures stay in those files for the pack builder, like the pages.
 */
export function isBundledItem(mode: PackMode, id: string, pageId: string): boolean {
  return pageId in BUNDLED_PAGES && !remoteItemKeys.has(`${mode}:${id}`);
}

const bundledThemes: Theme[] = Theme.array()
  .parse(themesJson)
  .filter((t) => !remoteThemeIds.has(t.id));

/** A downloaded pack whose pages already passed `validatePage`. */
export type InstalledPack = { id: string; version: number; theme?: Theme; pages: readonly ColoringPage[]; modes?: PackModes };

const NO_ITEMS: PackModes = { numbers: [], dots: [], reveal: [], puzzle: [], trace: [] };

/**
 * Free Drawing (docs/UX.md "Free Drawing"): the child's finished drawings, each a page to colour. Their theme is hidden
 * from the Color catalog (they are reached from the Draw tile) but gives them a title and a way back.
 */
export const DRAWINGS_THEME: Theme = { id: 'drawings', title: 'My Drawings', color: '#E0A04A', emoji: '✏️', order: -999, hidden: true };
/** Drawing page ids start with this. */
export const DRAWING_PREFIX = 'drawing-';

let drawings = new Map<string, ColoringPage>();

let installed: readonly InstalledPack[] = [];
let installedModeItems: PackModes = NO_ITEMS;
let installedPages = new Map<string, ColoringPage>();
let themes: Theme[] = sortThemes([DRAWINGS_THEME, ...bundledThemes]);
let revision = 0;
const listeners = new Set<() => void>();
const pageCache = new Map<string, ColoringPage | null>();

function sortThemes(list: Theme[]): Theme[] {
  return [...list].sort((a, b) => a.order - b.order);
}

/** Replaces the downloaded packs (at launch, and after each install) and tells subscribed screens. */
export function setInstalledPacks(packs: readonly InstalledPack[]): void {
  installed = packs;
  installedPages = new Map(packs.flatMap((p) => p.pages.map((page) => [page.id, page] as const)));
  installedModeItems = {
    numbers: packs.flatMap((p) => p.modes?.numbers ?? []),
    dots: packs.flatMap((p) => p.modes?.dots ?? []),
    reveal: packs.flatMap((p) => p.modes?.reveal ?? []),
    puzzle: packs.flatMap((p) => p.modes?.puzzle ?? []),
    trace: packs.flatMap((p) => p.modes?.trace ?? []),
  };
  themes = sortThemes([DRAWINGS_THEME, ...bundledThemes, ...packs.flatMap((p) => (p.theme ? [p.theme] : []))]);
  for (const id of [...pageCache.keys()]) if (!(id in BUNDLED_PAGES)) pageCache.delete(id);
  revision++;
  for (const l of listeners) l();
}

/** Replaces the finished drawings (at launch, and after each new one), newest first, and tells subscribed screens. */
export function setDrawings(pages: readonly ColoringPage[]): void {
  drawings = new Map(pages.map((p) => [p.id, p] as const));
  revision++;
  for (const l of listeners) l();
}

export function installedPacks(): readonly InstalledPack[] {
  return installed;
}

/** Activity entries from downloaded packs (src/content/numbers.ts and the like merge them with the bundled ones). */
export function installedItems<M extends PackMode>(mode: M): PackModes[M] {
  return installedModeItems[mode];
}

/** For `useSyncExternalStore`: changes whenever downloaded content changes. */
export function subscribeContent(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function contentRevision(): number {
  return revision;
}

type RawItem = { id: string; pageId?: string; colorPageId?: string };
const rawItems: Record<PackMode, readonly RawItem[]> = {
  numbers: numbersJson as RawItem[],
  dots: dotsJson as RawItem[],
  reveal: revealJson as RawItem[],
  puzzle: puzzleJson as RawItem[],
  trace: traceJson as RawItem[],
};
/** Activity entry ids the app ships, by mode (a pack may not reuse them). */
const bundledItemIds = Object.fromEntries(
  PACK_MODES.map((m) => [m, new Set(rawItems[m].filter((i) => isBundledItem(m, i.id, i.pageId ?? i.colorPageId ?? '')).map((i) => i.id))]),
) as Record<PackMode, Set<string>>;

/** Ids already taken (checked before a pack installs); `exceptPack` leaves out the pack being upgraded. */
export function existingContent(exceptPack?: string): {
  themeIds: Set<string>;
  pageIds: Set<string>;
  items: Record<PackMode, Set<string>>;
} {
  const others = installed.filter((p) => p.id !== exceptPack);
  const items = Object.fromEntries(
    PACK_MODES.map((m) => [m, new Set([...bundledItemIds[m], ...others.flatMap((p) => (p.modes?.[m] ?? []).map((i) => i.id))])]),
  ) as Record<PackMode, Set<string>>;
  return {
    themeIds: new Set([DRAWINGS_THEME.id, ...bundledThemes.map((t) => t.id), ...others.flatMap((p) => (p.theme ? [p.theme.id] : []))]),
    pageIds: new Set([...Object.keys(BUNDLED_PAGES), ...drawings.keys(), ...others.flatMap((p) => p.pages.map((page) => page.id))]),
    items,
  };
}

/** Themes shown in the catalog; hidden ones are left out. */
export function listThemes(): Theme[] {
  return themes.filter((t) => !t.hidden);
}

/** The page shown on a theme's catalog card: its `cover`, else its first page. */
export function themeCover(theme: Theme): ColoringPage | undefined {
  return (theme.cover ? getPage(theme.cover) : null) ?? listPages(theme.id)[0];
}

export function getTheme(id: string): Theme | undefined {
  return themes.find((t) => t.id === id);
}

export function getPage(id: string): ColoringPage | null {
  const drawn = drawings.get(id);
  if (drawn) return drawn;
  const downloaded = installedPages.get(id);
  if (downloaded) return downloaded;
  if (pageCache.has(id)) return pageCache.get(id) ?? null;
  const raw = BUNDLED_PAGES[id];
  let page: ColoringPage | null = null;
  if (raw !== undefined) {
    const result = ColoringPage.safeParse(raw);
    if (result.success) page = result.data;
    else if (__DEV__) console.warn(`Invalid page ${id}`, result.error.issues);
  }
  pageCache.set(id, page);
  return page;
}

/** A theme's pages: bundled first, then downloaded ones in pack order. Drawings: newest first. */
export function listPages(themeId: string): ColoringPage[] {
  if (themeId === DRAWINGS_THEME.id) return [...drawings.values()];
  return [...Object.keys(BUNDLED_PAGES), ...installedPages.keys()]
    .map(getPage)
    .filter((p): p is ColoringPage => p !== null && p.themeId === themeId);
}

/** For tests: raw bundled sources. */
export const bundledPageSources: Readonly<Record<string, unknown>> = BUNDLED_PAGES;
