import type { ColoringPage } from '@/content/schema/page';

import { isLandscape, pageToSvg, printHtml } from './pageSvg';
import { clampStep, stepOptions } from './steps';
import { newOwnPageId } from './ownPages';

const page: ColoringPage = {
  schemaVersion: 1,
  id: 'my-test',
  version: 1,
  themeId: 'my-pages',
  title: 'My drawing',
  ageBand: 'all',
  viewBox: [0, 0, 1024, 768],
  background: '#FFFFFF',
  outlineColor: '#1E1B2E',
  regions: [
    { id: 'part-1', d: 'M0 0 L10 0 L10 10 Z', fillRule: 'evenodd', locked: false },
    { id: 'artwork', d: 'M0 0 L20 0 L20 20 Z', fillRule: 'evenodd', locked: true, defaultFill: { type: 'solid', color: '#112233' } },
  ],
  outline: [],
};

describe('pageToSvg', () => {
  it('draws the parts white and the lines in their colour, in page order', () => {
    const svg = pageToSvg(page);
    expect(svg).toContain('viewBox="0 0 1024 768"');
    expect(svg.indexOf('fill="#FFFFFF"')).toBeLessThan(svg.indexOf('fill="#112233"'));
    expect(svg).toContain('fill-rule="evenodd"');
  });

  it('wraps it in a printable page, landscape for a wide picture', () => {
    expect(printHtml(page)).toContain('<svg');
    expect(isLandscape(page)).toBe(true);
    expect(isLandscape({ ...page, viewBox: [0, 0, 768, 1024] })).toBe(false);
  });
});

describe('My Pages helpers', () => {
  it('maps the adjuster steps to converter options, middle step the default', () => {
    expect(stepOptions(2, 2)).toEqual({ threshold: 0.72, gap: 0.008 });
    expect(stepOptions(9, -3)).toEqual({ threshold: 0.82, gap: 0.004 });
    expect(clampStep(2.6)).toBe(3);
  });

  it('makes page ids the registry recognises as own pages', () => {
    expect(newOwnPageId(1_700_000_000_000)).toMatch(/^my-[a-z0-9]+$/);
  });
});
