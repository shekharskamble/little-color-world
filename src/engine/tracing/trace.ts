// Trace-and-color progress: the child follows each stroke in order, from its start dot, in its direction.
// There is no failure state. A finger off the path, going backwards, or jumping ahead just makes no progress, and a
// finger that drifted off and comes back on the path a little ahead, moving forward, picks the ink up again.

import { dist, type Point } from '../geometry/path';
import { projectWithin, type Track } from './track';

export type TraceSettings = Readonly<{
  /** How far (page units) the finger may stray from the path and still count. */
  tolerance: number;
  /** How far ahead of the traced part the finger may be and still count; stops skipping to the end. */
  reach: number;
  /** Fraction of a stroke that completes it (the last few units are hard to hit exactly). */
  completeAt: number;
  /**
   * How far ahead of the ink a finger that is back on the path, moving forward along it, picks the ink up again. A
   * toddler drifts off the line and carries on beside it; without this, once they were more than `reach` ahead nothing
   * counted until they went back to the lead dot (owner 2026-12-28, TestFlight: "it often breaks and I had to start
   * again").
   */
  catchUp: number;
  /** How much further from the finger a part of the path may be and still be preferred for coming earlier (hairpins). */
  earlier: number;
}>;

/** Generous for ages 2–5 on a 1024-unit page. */
export const DEFAULT_TRACE_SETTINGS: TraceSettings = { tolerance: 56, reach: 72, completeAt: 0.94, catchUp: 200, earlier: 10 };

export type TraceState = Readonly<{
  /** Index of the stroke being traced; equals the stroke count when everything is done. */
  stroke: number;
  /** Arc length traced along the current stroke. */
  progress: number;
}>;

export const START: TraceState = { stroke: 0, progress: 0 };

export function isTraceDone(state: TraceState, strokes: readonly Track[]): boolean {
  return state.stroke >= strokes.length;
}

/**
 * One small finger step from `from` to `to`. Progress only moves forward, only along the current stroke, and only when
 * the finger itself moves forward along it: so approaching the start dot from the wrong side earns nothing.
 */
export function traceStep(strokes: readonly Track[], state: TraceState, from: Point, to: Point, settings = DEFAULT_TRACE_SETTINGS): TraceState {
  const track = strokes[state.stroke];
  if (!track) return state;
  // A stroke starts at its start dot; further along only counts once the traced part reaches it.
  const end = state.progress + (state.progress === 0 ? settings.tolerance / 2 : settings.reach);
  let hit = projectWithin(track, to, state.progress, end, settings.earlier);
  let before = projectWithin(track, from, state.progress, end, settings.earlier);
  if (!hit || !before || hit.offset > settings.tolerance || hit.at <= state.progress || hit.at <= before.at) {
    // Catching up, once the stroke is started (a new stroke still begins at its dot): both ends of the step on the
    // path, a little further ahead, and moving forward along it.
    if (state.progress === 0) return state;
    hit = projectWithin(track, to, state.progress, state.progress + settings.catchUp, settings.earlier);
    before = projectWithin(track, from, state.progress, state.progress + settings.catchUp, settings.earlier);
    if (!hit || !before || hit.offset > settings.tolerance || before.offset > settings.tolerance) return state;
    if (hit.at <= state.progress || hit.at <= before.at) return state;
  }
  if (hit.at >= track.length * settings.completeAt) return { stroke: state.stroke + 1, progress: 0 };
  return { stroke: state.stroke, progress: hit.at };
}

/**
 * A finger movement from `from` to `to` (`from` is null on touch-down, which never makes progress by itself). Fast
 * swipes deliver far-apart samples, so the move is split into steps no longer than half the tolerance.
 */
export function traceMove(
  strokes: readonly Track[],
  state: TraceState,
  from: Point | null,
  to: Point,
  settings = DEFAULT_TRACE_SETTINGS,
): TraceState {
  if (!from) return state;
  const steps = Math.max(1, Math.ceil(dist(from, to) / (settings.tolerance / 2)));
  let next = state;
  let last = from;
  for (let i = 1; i <= steps; i++) {
    const t = i / steps;
    const p = { x: from.x + t * (to.x - from.x), y: from.y + t * (to.y - from.y) };
    const before = next.stroke;
    next = traceStep(strokes, next, last, p, settings);
    last = p;
    // A finished stroke ends this movement; the next stroke picks up from the next sample.
    if (next.stroke !== before) return next;
  }
  return next;
}

/**
 * A saved state made safe for the item as it is now (content can change between versions): the stroke is clamped to
 * the item's strokes and the progress to that stroke. `completed` with no usable state means finished.
 */
export function restoreTrace(strokes: readonly Track[], saved: { stroke: number; progress: number } | null, completed: boolean): TraceState {
  if (!saved) return completed ? { stroke: strokes.length, progress: 0 } : START;
  const stroke = Math.max(0, Math.min(strokes.length, Math.floor(saved.stroke)));
  const track = strokes[stroke];
  const progress = track && Number.isFinite(saved.progress) ? Math.max(0, Math.min(track.length, saved.progress)) : 0;
  return { stroke, progress };
}
