import { mixHex } from '@/engine/fills/fills';

import type { Swatch } from './swatches';

/**
 * "Make my own colour" (owner request 2026-12-26, after launch feedback asking for custom pattern colours): a rainbow
 * field the child touches. Hue runs left to right; the top is pale, the middle full colour, the bottom dark. Pure, so
 * the colour a touch gives is tested, and the field is drawn from the same numbers (ColorPickerSheet.tsx), so the paint
 * matches the spot under the finger.
 */

/** A point on the field: 0..1 across (hue) and 0..1 down (pale to dark). */
export type FieldPoint = { x: number; y: number };

/** How far the top fades to white and the bottom to black (1 would reach pure white or black, already on the board). */
export const FIELD_LIGHT = 0.85;
export const FIELD_DARK = 0.7;

/** The hue stops across the field, evenly spaced, red to red, as bright toy colours (HSL saturation 90%, lightness 50%). */
export const FIELD_HUES: readonly string[] = Array.from({ length: 13 }, (_, i) => hsl((i * 30) % 360, 0.9, 0.5));

/** Where the field opens the first time: bright full colour, a little way into the reds. */
export const FIELD_START: FieldPoint = { x: 0.04, y: 0.5 };

/** The swatch name of a made colour: the selection key, so no board ball shows as picked while it is in use. */
export const CUSTOM_COLOR = 'custom';

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));

/** The colour at `p`, exactly as the field draws it: hue stops mixed across, then white above the middle or black below. */
export function fieldColor(p: FieldPoint): string {
  const x = clamp01(p.x);
  const y = clamp01(p.y);
  const t = x * (FIELD_HUES.length - 1);
  const i = Math.min(FIELD_HUES.length - 2, Math.floor(t));
  const base = mixHex(FIELD_HUES[i]!, FIELD_HUES[i + 1]!, t - i);
  return y < 0.5 ? mixHex(base, '#FFFFFF', ((0.5 - y) / 0.5) * FIELD_LIGHT) : mixHex(base, '#000000', ((y - 0.5) / 0.5) * FIELD_DARK);
}

/** A made colour as a swatch the tools paint with. */
export const customSwatch = (hex: string): Swatch => ({ name: CUSTOM_COLOR, fill: { type: 'solid', color: hex.toUpperCase() } });

/** Moves `p` one hue step left or right (VoiceOver's swipe up and down on the field), stopping at the ends. */
export const stepHue = (p: FieldPoint, dir: 1 | -1): FieldPoint => ({ ...p, x: clamp01(p.x + dir / (FIELD_HUES.length - 1)) });

/** #RRGGBB for an HSL colour (h in degrees, s and l 0..1). */
export function hsl(h: number, s: number, l: number): string {
  const a = s * Math.min(l, 1 - l);
  const f = (n: number) => {
    const k = (n + h / 30) % 12;
    const c = l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1));
    return Math.round(c * 255)
      .toString(16)
      .padStart(2, '0');
  };
  return `#${f(0)}${f(8)}${f(4)}`.toUpperCase();
}
