import { Canvas, Path, usePathValue, type SkPathBuilder } from '@shopify/react-native-skia';
import { useIsFocused } from 'expo-router';
import { useEffect, useMemo } from 'react';
import { StyleSheet } from 'react-native';
import { useFrameCallback, useReducedMotion, useSharedValue, type SharedValue } from 'react-native-reanimated';

import type { SeasonEffect as Effect } from '@/content/schema/season';

/**
 * A season's moving effect, in its own Canvas just above the backdrop (docs/UX.md "Seasons"). Not inside the
 * backdrop's Canvas: Skia's renderer does not pass React context through, and this needs the screen's focus. Each effect is one or two paths
 * rebuilt every frame on the UI thread, so it costs a handful of draw calls whatever the particle count. It is there
 * only while its screen is showing, and not at all with Reduce Motion on (the season's still art stays).
 *
 * Unmounted, not paused (owner 2026-12-28, iPad and simulator profiles): a Canvas with a path value redraws every frame
 * even while its clock stands still, and Skia draws these full-screen paths on the CPU. The Home screen stays mounted
 * under every activity, so its snow kept the main thread about 90% busy everywhere: Free Drawing's shapes jumped and
 * Trace lost the finger, because touches waited behind it. Switching it off took the idle main thread from about 2,400
 * samples to 37 in six seconds.
 */
export function SeasonEffect({ effect, w, h, u }: { effect: Effect; w: number; h: number; u: number }) {
  const focused = useIsFocused();
  const reduceMotion = useReducedMotion();
  // Seconds of animation so far; starts part-way in so the first frame already looks lived-in.
  const t = useSharedValue(40);
  const frame = useFrameCallback((info) => {
    t.value += (info.timeSincePreviousFrame ?? 0) / 1000;
  }, false);
  useEffect(() => {
    frame.setActive(focused && !reduceMotion);
  }, [frame, focused, reduceMotion]);

  const Particles = { snow: Snow, lanterns: Lanterns, sparkles: Sparkles, bats: Bats }[effect];
  if (!focused || reduceMotion) return null;
  return (
    <Canvas style={StyleSheet.absoluteFill} pointerEvents="none">
      <Particles t={t} w={w} h={h} u={u} />
    </Canvas>
  );
}

type Props = { t: SharedValue<number>; w: number; h: number; u: number };

/** Seeded, so every launch and every screen scatters particles the same way. */
function particles<T>(count: number, seed: number, make: (r: () => number, i: number) => T): T[] {
  let s = seed;
  const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  return Array.from({ length: count }, (_, i) => make(r, i));
}

function Snow({ t, w, h, u }: Props) {
  const flakes = useMemo(
    () =>
      particles(46, 11, (r) => ({
        x: r() * w,
        y: r() * h,
        r: (0.35 + r() * 0.55) * u,
        v: h / (14 + r() * 10),
        a: (0.8 + r() * 1.6) * u,
        f: 0.3 + r() * 0.5,
        p: r() * 6.28,
      })),
    [w, h, u],
  );
  const path = usePathValue((b: SkPathBuilder) => {
    'worklet';
    const s = t.value;
    for (const f of flakes) {
      const span = h + 4 * f.r;
      const y = ((f.y + s * f.v) % span) - 2 * f.r;
      b.addCircle(f.x + Math.sin(s * f.f + f.p) * f.a, y, f.r);
    }
  });
  return (
    <>
      <Path path={path} color="#FFFFFF" />
      <Path path={path} style="stroke" strokeWidth={u * 0.12} color="#C9DEF3" />
    </>
  );
}

function Lanterns({ t, w, h, u }: Props) {
  const lanterns = useMemo(
    () =>
      particles(7, 23, (r, i) => ({
        x: ((i + 0.2 + r() * 0.6) / 7) * w,
        y: r() * h,
        s: (1.8 + r() * 1.2) * u,
        v: h / (26 + r() * 14),
        a: (1 + r() * 1.5) * u,
        p: r() * 6.28,
      })),
    [w, h, u],
  );
  const body = usePathValue((b: SkPathBuilder) => {
    'worklet';
    const s = t.value;
    for (const l of lanterns) {
      const span = h + 6 * l.s;
      const y = h + 3 * l.s - ((l.y + s * l.v) % span);
      const x = l.x + Math.sin(s * 0.5 + l.p) * l.a;
      b.addOval({ x: x - l.s, y: y - 0.9 * l.s, width: 2 * l.s, height: 1.8 * l.s });
    }
  });
  const trim = usePathValue((b: SkPathBuilder) => {
    'worklet';
    const s = t.value;
    for (const l of lanterns) {
      const span = h + 6 * l.s;
      const y = h + 3 * l.s - ((l.y + s * l.v) % span);
      const x = l.x + Math.sin(s * 0.5 + l.p) * l.a;
      b.addRect({ x: x - 0.5 * l.s, y: y - 1.15 * l.s, width: l.s, height: 0.32 * l.s });
      b.addRect({ x: x - 0.5 * l.s, y: y + 0.83 * l.s, width: l.s, height: 0.32 * l.s });
      b.addRect({ x: x - 0.08 * l.s, y: y + 1.15 * l.s, width: 0.16 * l.s, height: 0.7 * l.s });
    }
  });
  return (
    <>
      <Path path={body} color="#E53935" opacity={0.9} />
      <Path path={trim} color="#F5B82E" opacity={0.9} />
    </>
  );
}

function Sparkles({ t, w, h, u }: Props) {
  const stars = useMemo(
    () => particles(16, 37, (r) => ({ x: r() * w, y: (0.04 + r() * 0.5) * h, r: (1.2 + r() * 1.4) * u, f: 0.8 + r() * 1.2, p: r() * 6.28 })),
    [w, h, u],
  );
  const path = usePathValue((b: SkPathBuilder) => {
    'worklet';
    const s = t.value;
    for (const st of stars) {
      const r = st.r * (0.25 + 0.75 * (0.5 + 0.5 * Math.sin(s * st.f + st.p)));
      b.moveTo(st.x, st.y - r);
      b.quadTo(st.x, st.y, st.x + r, st.y);
      b.quadTo(st.x, st.y, st.x, st.y + r);
      b.quadTo(st.x, st.y, st.x - r, st.y);
      b.quadTo(st.x, st.y, st.x, st.y - r);
      b.close();
    }
  });
  return <Path path={path} color="#FFC93C" />;
}

function Bats({ t, w, h, u }: Props) {
  const bats = useMemo(
    () => particles(4, 51, (r, i) => ({ x: r() * w, y: (0.07 + i * 0.08 + r() * 0.04) * h, s: (1.6 + r() * 1) * u, v: w / (16 + r() * 8), p: r() * 6.28 })),
    [w, h, u],
  );
  const body = usePathValue((b: SkPathBuilder) => {
    'worklet';
    const s = t.value;
    for (const bat of bats) {
      const span = w + 8 * bat.s;
      const x = ((bat.x + s * bat.v) % span) - 4 * bat.s;
      const y = bat.y + Math.sin(s * 1.3 + bat.p) * 1.5 * u;
      const z = bat.s;
      // Wings beat about three times a second: k is how far up the tips are.
      const k = 0.35 + 0.65 * (0.5 + 0.5 * Math.sin(s * 18 + bat.p));
      for (const dir of [-1, 1]) {
        b.moveTo(x, y - 0.2 * z);
        b.quadTo(x + dir * 0.8 * z, y - 1.1 * z * k, x + dir * 1.9 * z, y - 0.7 * z * k);
        b.quadTo(x + dir * 1.4 * z, y + 0.05 * z, x + dir * 1.3 * z, y + 0.45 * z);
        b.quadTo(x + dir * 0.9 * z, y + 0.1 * z, x + dir * 0.55 * z, y + 0.4 * z);
        b.quadTo(x + dir * 0.35 * z, y + 0.1 * z, x, y + 0.3 * z);
        b.close();
        b.moveTo(x + dir * 0.2 * z, y - 0.3 * z);
        b.lineTo(x + dir * 0.42 * z, y - 0.8 * z);
        b.lineTo(x + dir * 0.5 * z, y - 0.2 * z);
        b.close();
      }
      b.addCircle(x, y, 0.5 * z);
    }
  });
  const eyes = usePathValue((b: SkPathBuilder) => {
    'worklet';
    const s = t.value;
    for (const bat of bats) {
      const span = w + 8 * bat.s;
      const x = ((bat.x + s * bat.v) % span) - 4 * bat.s;
      const y = bat.y + Math.sin(s * 1.3 + bat.p) * 1.5 * u;
      b.addCircle(x - 0.2 * bat.s, y - 0.08 * bat.s, 0.11 * bat.s);
      b.addCircle(x + 0.2 * bat.s, y - 0.08 * bat.s, 0.11 * bat.s);
    }
  });
  return (
    <>
      <Path path={body} color="#6B4A8E" />
      <Path path={eyes} color="#FFFFFF" />
    </>
  );
}
