import { SolidFill } from '@/content/schema/fill';

import { CUSTOM_COLOR, FIELD_HUES, customSwatch, fieldColor, hsl, stepHue } from './customColor';

describe('make my own colour', () => {
  it('converts HSL like the browser does', () => {
    expect(hsl(0, 1, 0.5)).toBe('#FF0000');
    expect(hsl(120, 1, 0.5)).toBe('#00FF00');
    expect(hsl(240, 1, 0.5)).toBe('#0000FF');
    expect(hsl(0, 0, 1)).toBe('#FFFFFF');
  });

  it('runs red to red across the field in bright colours', () => {
    expect(FIELD_HUES).toHaveLength(13);
    expect(FIELD_HUES[0]).toBe(FIELD_HUES[12]);
    expect(fieldColor({ x: 0, y: 0.5 })).toBe(FIELD_HUES[0]);
    expect(fieldColor({ x: 1, y: 0.5 })).toBe(FIELD_HUES[12]);
    expect(fieldColor({ x: 4 / 12, y: 0.5 })).toBe(FIELD_HUES[4]); // green
  });

  it('is pale at the top and dark at the bottom, never pure white or black', () => {
    const top = fieldColor({ x: 8 / 12, y: 0 });
    const bottom = fieldColor({ x: 8 / 12, y: 1 });
    expect(top).not.toBe('#FFFFFF');
    expect(bottom).not.toBe('#000000');
    const sum = (h: string) => [1, 3, 5].reduce((n, i) => n + parseInt(h.slice(i, i + 2), 16), 0);
    expect(sum(top)).toBeGreaterThan(sum(fieldColor({ x: 8 / 12, y: 0.5 })));
    expect(sum(bottom)).toBeLessThan(sum(fieldColor({ x: 8 / 12, y: 0.5 })));
  });

  it('keeps touches past the edges on the field', () => {
    expect(fieldColor({ x: -1, y: 2 })).toBe(fieldColor({ x: 0, y: 1 }));
  });

  it('paints a made colour as a plain colour the saved data accepts', () => {
    const s = customSwatch(fieldColor({ x: 0.3, y: 0.3 }));
    expect(s.name).toBe(CUSTOM_COLOR);
    expect(SolidFill.safeParse(s.fill).success).toBe(true);
  });

  it('steps the hue for VoiceOver and stops at the ends', () => {
    expect(stepHue({ x: 0, y: 0.5 }, -1).x).toBe(0);
    expect(stepHue({ x: 0, y: 0.5 }, 1).x).toBeCloseTo(1 / 12);
    expect(stepHue({ x: 1, y: 0.2 }, 1)).toEqual({ x: 1, y: 0.2 });
  });
});
