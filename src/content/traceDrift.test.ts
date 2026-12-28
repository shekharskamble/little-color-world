import { flattenPath } from '@/engine/geometry/path';
import { DEFAULT_TRACE_SETTINGS, isTraceDone, START, traceMove, type TraceState } from '@/engine/tracing/trace';
import { directionAt, pointAt, trackFromSubpath, type Track } from '@/engine/tracing/track';

import { listTraces } from './traces';

/**
 * A wobbly toddler on every real Trace picture (owner 2026-12-28, TestFlight: tracing "often breaks"): the finger
 * zigzags up to 30 units either side of the line, and every 300 units it drifts 75 off the line for 110 units while
 * carrying on beside it, then comes back (not in a stroke's last 90 units, where the child has to reach its end).
 */
function wobblyTrace(tracks: readonly Track[], settings = DEFAULT_TRACE_SETTINGS): TraceState {
  let state = START;
  for (const track of tracks) {
    let prev: { x: number; y: number } | null = null;
    for (let s = 0; s <= track.length + 6; s += 6) {
      const at = pointAt(track, Math.min(s, track.length));
      const dir = directionAt(track, Math.min(s, track.length));
      // Not in a stroke's last stretch: the child comes back on the line to reach its end.
      const drifting = s > 100 && s < track.length - 90 && s % 300 < 110;
      const side = drifting ? 75 : 30 * Math.sin(s / 40);
      const p = { x: at.x - dir.y * side, y: at.y + dir.x * side };
      state = traceMove(tracks, state, prev, p, settings);
      prev = p;
    }
  }
  return state;
}

describe('tracing the real pictures with a wobbly finger', () => {
  const items = listTraces('pictures').map((item) => ({ id: item.id, tracks: item.strokes.map((s) => trackFromSubpath(flattenPath(s.d)[0]!)) }));

  it.each(items.map((i) => [i.id, i] as const))('%s finishes without going back to the dot', (_, { tracks }) => {
    expect(isTraceDone(wobblyTrace(tracks), tracks)).toBe(true);
  });

  // Before the catch-up every one of them broke this way (34 of 34 on 2026-12-28).
  it('would have broken on most of them before the catch-up', () => {
    const before = { ...DEFAULT_TRACE_SETTINGS, catchUp: 0 };
    const broken = items.filter(({ tracks }) => !isTraceDone(wobblyTrace(tracks, before), tracks));
    expect(broken.length).toBeGreaterThan(items.length / 2);
  });
});
