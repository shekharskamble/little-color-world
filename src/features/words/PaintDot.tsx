import { View } from 'react-native';

import { fillBaseColor, type FillStyle } from '@/content/schema/fill';

/**
 * A round dot of a Word Search paint, behind a letter. A plain view, not a Skia canvas (owner 2026-12-28: a found word's
 * letters sometimes stayed white until the next touch; a 6 × 6 grid mounted up to 36 small canvases, and a newly mounted
 * one can stay blank until something redraws it). The paints are solid colours, so nothing is lost.
 */
export function PaintDot({ fill, size }: { fill: FillStyle; size: number }) {
  return <View pointerEvents="none" style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: fillBaseColor(fill) }} />;
}
