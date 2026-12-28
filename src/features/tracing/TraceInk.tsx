import { Circle, DashPathEffect, Group, Path, Skia, type SkPath } from '@shopify/react-native-skia';

import type { TraceItem } from '@/content/schema/trace';
import { flattenPath } from '@/engine/geometry/path';
import type { TraceState } from '@/engine/tracing/trace';
import { pointAt, trackFromSubpath, type Track } from '@/engine/tracing/track';
import { STAR_COLORS } from '@/features/coloring/celebrationStars';

/**
 * Look of the guide, in page units: chunky for letters, finer round a picture's outline (owner 2026-11-29: too thick).
 * A picture's dots are beads: a ring in the crayon's colour with a white middle (`core`), so the path reads as a road
 * to follow, apart from the drawing (owner 2026-12-28: the grey dots got lost in it).
 */
const LOOK = {
  letters: { dot: 16, gap: 34, ink: 44, core: 0 },
  pictures: { dot: 17, gap: 30, ink: 16, core: 8 },
} as const;
const DOT_COLOR = '#8A7F94';

export function traceLook(item: TraceItem) {
  return item.set === 'pictures' ? LOOK.pictures : LOOK.letters;
}

/** Each item's measured strokes and Skia paths, built once and shared by the picker and the tracing screen. */
const cache = new Map<string, { tracks: Track[]; paths: SkPath[] }>();
export function traceGeometry(item: TraceItem): { tracks: Track[]; paths: SkPath[] } {
  const key = `${item.id}@${item.version}`;
  let g = cache.get(key);
  if (!g) {
    g = {
      tracks: item.strokes.map((s) => trackFromSubpath(flattenPath(s.d)[0]!)),
      paths: item.strokes.map((s) => Skia.Path.MakeFromSVGString(s.d)!),
    };
    cache.set(key, g);
  }
  return g;
}

/** The crayon colour an item is traced in (the same on the tracing screen and its thumbnail). */
export function inkColor(item: TraceItem): string {
  return STAR_COLORS[item.order % STAR_COLORS.length]!;
}

type Bead = { at: number; x: number; y: number };
const beadCache = new Map<string, Bead[][]>();
/** Where each stroke's beads sit: every `gap` along it from its start, the same whatever has been traced. */
function beadSpots(item: TraceItem): Bead[][] {
  const key = `${item.id}@${item.version}`;
  let b = beadCache.get(key);
  if (!b) {
    const gap = traceLook(item).gap;
    b = traceGeometry(item).tracks.map((t) => {
      const out: Bead[] = [];
      for (let at = 0; at <= t.length; at += gap) out.push({ at, ...pointAt(t, at) });
      return out;
    });
    beadCache.set(key, b);
  }
  return b;
}

/**
 * Which strokes to draw: `all` (thumbnails); `settled`, the strokes that do not change while the finger moves (the
 * traced ones' ink and the beads of the ones still to come); `current`, the stroke being traced. The tracing screen
 * gives each its own canvas, so a move redraws one stroke, not the whole outline (owner 2026-12-28, iPad profile).
 */
export type InkPart = 'all' | 'settled' | 'current';

/**
 * Crayon ink along what is traced, in page units (draw inside the page transform). With `dots`, the untraced part of
 * each stroke shows as beads (pictures) or a dotted line (letters), as on the tracing screen; thumbnails leave them out.
 * A picture's beads are circles, which the GPU draws, not a dashed line, which Skia rasterises on the CPU.
 */
export function TraceInk({ item, state, dots = false, part = 'all' }: { item: TraceItem; state: TraceState; dots?: boolean; part?: InkPart }) {
  const { tracks, paths } = traceGeometry(item);
  const ink = inkColor(item);
  const look = traceLook(item);
  const beads = look.core > 0 ? beadSpots(item) : null;
  return (
    <Group>
      {paths.map((path, i) => {
        const wanted = part === 'all' || (part === 'current' ? i === state.stroke : i !== state.stroke);
        if (!wanted) return null;
        const track = tracks[i]!;
        const done = i < state.stroke ? 1 : i === state.stroke && track.length > 0 ? state.progress / track.length : 0;
        const traced = done * track.length;
        return (
          <Group key={i}>
            {dots && done < 1 && beads &&
              beads[i]!.filter((b) => b.at >= traced).map((b) => (
                <Group key={b.at}>
                  <Circle cx={b.x} cy={b.y} r={look.dot / 2} color={ink} />
                  <Circle cx={b.x} cy={b.y} r={look.core / 2} color="#FFFFFF" />
                </Group>
              ))}
            {dots && done < 1 && !beads && (
              <Path path={path} start={done} end={1} style="stroke" strokeWidth={look.dot} strokeCap="round" color={DOT_COLOR}>
                <DashPathEffect intervals={[0.01, look.gap]} />
              </Path>
            )}
            {done > 0 && (
              <Path path={path} start={0} end={done} style="stroke" strokeWidth={look.ink} strokeCap="round" strokeJoin="round" color={ink} />
            )}
          </Group>
        );
      })}
    </Group>
  );
}
