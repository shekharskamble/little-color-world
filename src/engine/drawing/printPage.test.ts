import type { ColoringPage } from '../../content/schema/page';
import { isLandscape, linesSvg, pictureImg, printHtml } from './printPage';

const page: ColoringPage = {
  schemaVersion: 1,
  id: 'drawing-test',
  version: 1,
  themeId: 'drawings',
  title: 'My drawing',
  ageBand: 'all',
  viewBox: [0, 0, 1024, 768],
  background: '#FFFFFF',
  outlineColor: '#1E1B2E',
  regions: [
    { id: 'part-1', d: 'M0 0 L10 0 L10 10 Z', fillRule: 'evenodd', locked: false, defaultFill: { type: 'solid', color: '#FF0000' } },
    { id: 'artwork', d: 'M0 0 L20 0 L20 20 Z', fillRule: 'evenodd', locked: true, defaultFill: { type: 'solid', color: '#112233' } },
  ],
  outline: [],
};

describe('printing a drawing', () => {
  it('prints the lines on white: parts blank whatever their colour, the locked lines in theirs', () => {
    const svg = linesSvg(page);
    expect(svg).toContain('viewBox="0 0 1024 768"');
    expect(svg).toContain('<path d="M0 0 L10 0 L10 10 Z" fill="#FFFFFF" fill-rule="evenodd"/>');
    expect(svg).toContain('fill="#112233"');
    expect(svg).not.toContain('#FF0000');
  });

  it('draws outline strokes when a page has them', () => {
    const withOutline = { ...page, outline: [{ d: 'M1 1 L5 5', strokeWidth: 9, lineCap: 'round' as const, lineJoin: 'round' as const }] };
    expect(linesSvg(withOutline)).toContain('stroke-width="9"');
  });

  it('wraps an SVG or the coloured picture in a page that fills the paper', () => {
    expect(printHtml(linesSvg(page))).toMatch(/^<!doctype html>.*@page \{ margin: 12mm; \}/s);
    expect(printHtml(pictureImg('AAAA'))).toContain('<img src="data:image/png;base64,AAAA" alt=""/>');
  });

  it('picks landscape paper for a wide page', () => {
    expect(isLandscape(page)).toBe(true);
    expect(isLandscape({ ...page, viewBox: [0, 0, 600, 800] })).toBe(false);
  });
});
