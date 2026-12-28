import type { ColoringPage } from './schema/page';
import { existingContent, getPage, getTheme, listPages, listThemes, MY_PAGES_THEME, setOwnPages, setOwnPagesEnabled, themeCover } from './registry';

describe('registry themes', () => {
  it('leaves hidden themes out of the catalog but can still find them', () => {
    expect(listThemes().map((t) => t.id)).not.toContain('shapes');
    expect(getTheme('shapes')?.hidden).toBe(true);
  });

  it('gives every catalog theme a cover page from that theme', () => {
    for (const t of listThemes().filter((x) => listPages(x.id).length > 0)) {
      const cover = themeCover(t);
      expect(cover?.themeId).toBe(t.id);
      if (t.cover) expect(cover?.id).toBe(t.cover);
    }
  });

  it('has no cover for a theme without pages yet', () => {
    const t = { ...getTheme('food')!, id: 'no-pages-yet', cover: undefined };
    expect(themeCover(t)).toBeUndefined();
  });

  it('falls back to the first page when the cover is missing', () => {
    const t = { ...getTheme('animals')!, cover: 'no-such-page' };
    expect(themeCover(t)?.id).toBe(listPages('animals')[0]!.id);
  });
});

describe('My Pages', () => {
  const own = (id: string): ColoringPage => ({
    schemaVersion: 1,
    id,
    version: 1,
    themeId: MY_PAGES_THEME.id,
    title: 'My drawing',
    ageBand: 'all',
    viewBox: [0, 0, 1024, 768],
    background: '#FFFFFF',
    outlineColor: '#1E1B2E',
    regions: [{ id: 'part-1', d: 'M0 0 L100 0 L100 100 Z', fillRule: 'evenodd', locked: false }],
    outline: [],
  });
  afterEach(() => {
    setOwnPages([]);
    setOwnPagesEnabled(false);
  });

  it('is off by default: no theme, no pages, no way to open one', () => {
    setOwnPages([own('my-a')]);
    expect(listThemes().map((t) => t.id)).not.toContain('my-pages');
    expect(listPages('my-pages')).toEqual([]);
    expect(getPage('my-a')).toBeNull();
    // The id stays taken for packs even while hidden.
    expect(existingContent().pageIds.has('my-a')).toBe(true);
  });

  it('once turned on, is the first catalog theme, even with no pages', () => {
    setOwnPagesEnabled(true);
    expect(listThemes()[0]?.id).toBe('my-pages');
    expect(listPages('my-pages')).toEqual([]);
  });

  it('serves the pages handed in, in their order, while on', () => {
    setOwnPagesEnabled(true);
    setOwnPages([own('my-b'), own('my-a')]);
    expect(listPages('my-pages').map((p) => p.id)).toEqual(['my-b', 'my-a']);
    expect(getPage('my-a')?.title).toBe('My drawing');
    expect(themeCover(MY_PAGES_THEME)?.id).toBe('my-b');
    setOwnPages([]);
    expect(getPage('my-a')).toBeNull();
  });
});
