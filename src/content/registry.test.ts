import type { ColoringPage } from './schema/page';
import { DRAWINGS_THEME, existingContent, getPage, getTheme, listPages, listThemes, setDrawings, themeCover } from './registry';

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

describe('drawings', () => {
  const drawing = (id: string): ColoringPage => ({
    schemaVersion: 1,
    id,
    version: 1,
    themeId: DRAWINGS_THEME.id,
    title: 'My drawing',
    ageBand: 'all',
    viewBox: [0, 0, 1024, 768],
    background: '#FFFFFF',
    outlineColor: '#1E1B2E',
    regions: [{ id: 'part-1', d: 'M0 0 L100 0 L100 100 Z', fillRule: 'evenodd', locked: false }],
    outline: [],
  });
  afterEach(() => setDrawings([]));

  it('serves drawings, newest first, but keeps their theme out of the catalog', () => {
    setDrawings([drawing('drawing-b'), drawing('drawing-a')]);
    expect(listPages('drawings').map((p) => p.id)).toEqual(['drawing-b', 'drawing-a']);
    expect(getPage('drawing-a')?.title).toBe('My drawing');
    expect(getTheme('drawings')?.hidden).toBe(true);
    expect(listThemes().map((t) => t.id)).not.toContain('drawings');
    expect(existingContent().pageIds.has('drawing-a')).toBe(true);
  });
});
