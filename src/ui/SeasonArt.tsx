import { Canvas, Group, Path, Skia, type SkPath } from '@shopify/react-native-skia';
import { useEffect, useMemo, useState, useSyncExternalStore } from 'react';
import { AppState, Platform, Settings } from 'react-native';

import { allSeasons, subscribeSeasons } from '@/content/seasons';
import { activeSeason, localDay, msUntilMidnight, type Season, type SeasonArt, type SeasonDrawing } from '@/content/schema/season';

/**
 * Store screenshots and preview videos are made on the plain meadow, whatever the date, so the content files never need
 * editing for a shoot: development builds launched with `-LCWScreenshots 1` (tools/store/shots.sh), and local Release
 * builds made with `EXPO_PUBLIC_STORE_CAPTURE=1` for recording the preview video (docs/ASO.md). Never set for a build
 * that ships, where the variable is absent.
 */
const SCREENSHOTS =
  (__DEV__ && Platform.OS === 'ios' && Boolean(Settings.get('LCWScreenshots'))) || process.env.EXPO_PUBLIC_STORE_CAPTURE === '1';
/** Development builds only: `-LCWSeason <id>` shows that season whatever the date (for photographing a season early). */
const FORCED_SEASON: string | undefined =
  __DEV__ && Platform.OS === 'ios' && typeof Settings.get('LCWSeason') === 'string' ? (Settings.get('LCWSeason') as string) : undefined;

/** The season showing today, or null for the plain meadow. Re-checks at local midnight and when the app comes back. */
export function useActiveSeason(): Season | null {
  const seasons = useSyncExternalStore(subscribeSeasons, allSeasons);
  const [day, setDay] = useState(() => localDay(new Date()));
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    const schedule = () => {
      timer = setTimeout(() => {
        setDay(localDay(new Date()));
        schedule();
      }, msUntilMidnight(new Date()) + 1000);
    };
    schedule();
    const sub = AppState.addEventListener('change', (s) => {
      if (s === 'active') setDay(localDay(new Date()));
    });
    return () => {
      clearTimeout(timer);
      sub.remove();
    };
  }, []);
  return useMemo(() => {
    if (FORCED_SEASON) return seasons.find((x) => x.id === FORCED_SEASON) ?? null;
    return SCREENSHOTS ? null : activeSeason(seasons, day);
  }, [seasons, day]);
}

type Prepared = { path: SkPath; fill?: string; stroke?: string; width: number; opacity: number }[];
const prepared = new WeakMap<SeasonDrawing, Prepared>();

/** Skia paths for a drawing, made once per drawing. A path Skia cannot read is left out rather than crashing. */
function prepare(drawing: SeasonDrawing): Prepared {
  let out = prepared.get(drawing);
  if (!out) {
    out = [];
    for (const s of drawing.shapes) {
      const path = Skia.Path.MakeFromSVGString(s.d);
      if (path) out.push({ path, fill: s.fill, stroke: s.stroke, width: s.width ?? 1, opacity: s.opacity ?? 1 });
    }
    prepared.set(drawing, out);
  }
  return out;
}

function Shapes({ drawing }: { drawing: SeasonDrawing }) {
  return (
    <>
      {prepare(drawing).map((s, i) => (
        <Group key={i} opacity={s.opacity}>
          {s.fill && <Path path={s.path} color={s.fill} />}
          {s.stroke && <Path path={s.path} style="stroke" strokeWidth={s.width} strokeCap="round" strokeJoin="round" color={s.stroke} />}
        </Group>
      ))}
    </>
  );
}

/** Where a piece of art sits on a w × h screen (schema/season.ts SeasonArt), in points. */
export function artBox(art: SeasonArt, w: number, h: number, u: number): { x: number; y: number; scale: number } {
  const width = art.size * u;
  const scale = width / art.viewBox[0];
  const height = art.viewBox[1] * scale;
  const left = art.at === 'top-left' || art.at === 'left' || art.at === 'bottom-left';
  const right = art.at === 'top-right' || art.at === 'right' || art.at === 'bottom-right';
  const top = art.at === 'top-left' || art.at === 'top' || art.at === 'top-right';
  const bottom = art.at === 'bottom-left' || art.at === 'bottom' || art.at === 'bottom-right';
  const x = left ? art.x * u : right ? w - art.x * u - width : w / 2 + art.x * u - width / 2;
  const y = top ? art.y * u : bottom ? h - art.y * u - height : h / 2 + art.y * u - height / 2;
  return { x, y, scale };
}

/** One piece of season art, inside the backdrop's Canvas. */
export function SeasonArtGroup({ art, w, h, u }: { art: SeasonArt; w: number; h: number; u: number }) {
  const { x, y, scale } = artBox(art, w, h, u);
  return (
    <Group transform={[{ translateX: x }, { translateY: y }, { scale }]}>
      <Shapes drawing={art} />
    </Group>
  );
}

/** A drawing in its own small Canvas, `width` points wide (the season's touch on the Home title). */
export function SeasonDrawingView({ drawing, width }: { drawing: SeasonDrawing; width: number }) {
  const scale = width / drawing.viewBox[0];
  const height = drawing.viewBox[1] * scale;
  return (
    <Canvas style={{ width, height }} pointerEvents="none">
      <Group transform={[{ scale }]}>
        <Shapes drawing={drawing} />
      </Group>
    </Canvas>
  );
}
