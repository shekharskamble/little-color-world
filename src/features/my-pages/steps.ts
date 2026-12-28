import type { PhotoPageOptions } from '@/engine/photoPage/convert';

/**
 * The grown-up's two adjusters on the preview (docs/UX.md "My Pages"), five steps each, the middle one the default.
 * "Line strength": more picks up fainter lines. "Close gaps": more joins lines that nearly meet.
 */
export const STEP_COUNT = 5;
export const DEFAULT_STEP = 2;
const THRESHOLDS = [0.62, 0.67, 0.72, 0.77, 0.82] as const;
const GAPS = [0.004, 0.006, 0.008, 0.012, 0.016] as const;

export function stepOptions(lineStep: number, gapStep: number): Partial<PhotoPageOptions> {
  return { threshold: THRESHOLDS[clampStep(lineStep)], gap: GAPS[clampStep(gapStep)] };
}

export function clampStep(step: number): number {
  return Math.max(0, Math.min(STEP_COUNT - 1, Math.round(step)));
}

/** Above this share of coloured pixels the preview suggests a blank sheet (convert.ts `stats.coloured`). */
export const COLOURED_WARNING = 0.12;
