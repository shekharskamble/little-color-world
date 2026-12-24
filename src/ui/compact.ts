import { useWindowDimensions } from 'react-native';

/**
 * Compact layout (docs/IPHONE.md): phones in landscape are 320–440 points tall, every iPad is 744 or more. Below this
 * height the shared pieces (screen padding, round buttons, titles, picture cards) shrink so the activity still fits;
 * at or above it nothing changes, so the iPad layout stays exactly as designed.
 */
export const COMPACT_MAX_HEIGHT = 600;

export function isCompactHeight(height: number): boolean {
  return height < COMPACT_MAX_HEIGHT;
}

/** True on a short screen (an iPhone in landscape). */
export function useCompact(): boolean {
  return isCompactHeight(useWindowDimensions().height);
}

/** Round buttons in compact layout: this share of their iPad size, never under the compact touch minimum. */
export const COMPACT_BUTTON_SCALE = 0.68;
/** Big enough for a small finger on a phone (Apple's minimum is 44). */
export const COMPACT_TOUCH_MIN = 48;

/** Every round button in a phone activity's side rails (docs/IPHONE.md: one size, so nothing looks mismatched). */
export const RAIL_BUTTON = 48;

/** A round button's diameter for the layout in use. */
export function buttonDiameter(diameter: number, compact: boolean, touchMin: number): number {
  return compact ? Math.max(Math.round(diameter * COMPACT_BUTTON_SCALE), COMPACT_TOUCH_MIN) : Math.max(diameter, touchMin);
}
