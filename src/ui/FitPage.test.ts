import { fitPageBox } from './FitPage';

describe('fitPageBox', () => {
  it('fills the height when the space is wider than the page (iPhone 17 Pro)', () => {
    expect(fitPageBox(534, 383, 4 / 3, 4)).toEqual({ width: 505, height: 382 });
  });
  it('fills the width when the space is narrower (iPhone SE)', () => {
    expect(fitPageBox(445, 365, 4 / 3, 4)).toEqual({ width: 445, height: 337 });
  });
  it('keeps the page shape, so nothing of the picture is cropped', () => {
    const { width, height } = fitPageBox(600, 400, 4 / 3, 4);
    expect(Math.abs(width / (height - 4) - 4 / 3)).toBeLessThan(0.01);
  });
  it('is empty before the space is measured', () => {
    expect(fitPageBox(0, 0, 4 / 3)).toEqual({ width: 0, height: 0 });
  });
});
