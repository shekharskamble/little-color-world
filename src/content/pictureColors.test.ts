import { pagesWithColors, pictureColors } from './pictureColors';
import { getPage } from './registry';
import { listTraces } from './traces';

describe('hand-picked picture colours', () => {
  it.each(pagesWithColors())('%s colours only its own colourable parts, in plain hex', (pageId) => {
    const page = getPage(pageId);
    expect(page).toBeDefined();
    const colourable = new Set(page!.regions.filter((r) => !r.locked && r.id !== 'background').map((r) => r.id));
    const fills = pictureColors(pageId)!;
    expect(Object.keys(fills).length).toBeGreaterThan(0);
    for (const [id, fill] of Object.entries(fills)) {
      expect(colourable.has(id)).toBe(true);
      expect(fill).toEqual({ type: 'solid', color: expect.stringMatching(/^#[0-9A-F]{6}$/) });
    }
  });

  it('covers every Trace picture, so finishing one always colours it', () => {
    const missing = listTraces('pictures').filter((t) => !pictureColors(t.colorPageId)).map((t) => t.colorPageId);
    expect(missing).toEqual([]);
  });
});
