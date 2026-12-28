import { Canvas, Group, Path, Skia } from '@shopify/react-native-skia';
import { memo, useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withTiming, type SharedValue } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { fillBaseColor } from '@/content/schema/fill';
import { isVeryLight } from '@/engine/fills/fills';
import type { Celebration } from '@/features/coloring/Celebration';
import type { StarFlight } from '@/features/coloring/celebrationStars';
import { ICONS } from '@/ui/icons';
import { colors } from '@/ui/tokens';

const STAR = Skia.Path.MakeFromSVGString(ICONS.star[0].d)!;
/** The star icon is drawn on a 48 grid around (24, 24). */
const GRID = 48;

/**
 * Trace's stars when a stroke is finished: the same bursts as CelebrationLayer, but each star is drawn once in a small
 * canvas and moved as a view. CelebrationLayer animates values inside one full-screen Skia canvas, and on the owner's
 * iPad touches then arrived late and in bursts for the half second after each stroke (owner 2026-12-28, touch log), just
 * when the child carries on into the next stroke. Solid fills only, as Trace uses.
 */
export function StrokeStars({ items, onDone }: { items: readonly Celebration[]; onDone: (key: number) => void }) {
  if (items.length === 0) return null;
  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      {items.map((c) => (
        <Burst key={c.key} item={c} onDone={onDone} />
      ))}
    </View>
  );
}

function Burst({ item, onDone }: { item: Celebration; onDone: (key: number) => void }) {
  const progress = useSharedValue(0);
  useEffect(() => {
    progress.set(
      withTiming(1, { duration: item.duration, easing: Easing.linear }, (finished) => {
        if (finished) scheduleOnRN(onDone, item.key);
      }),
    );
  }, [item, onDone, progress]);
  return item.stars.map((s, i) => <FlyingStar key={i} progress={progress} s={s} />);
}

function FlyingStar({ progress, s }: { progress: SharedValue<number>; s: StarFlight }) {
  const moves = s.x0 !== s.x1 || s.y0 !== s.y1;
  const style = useAnimatedStyle(() => {
    const t = Math.min(1, Math.max(0, (progress.get() - s.delay) / (1 - s.delay)));
    const e = 1 - (1 - t) ** 3;
    // Moving stars pop in from small; with reduced motion they keep one size and only fade.
    const grow = moves ? 0.3 + 0.7 * Math.min(1, t / 0.15) : 1;
    return {
      opacity: t <= 0 ? 0 : t > 0.7 ? (1 - t) / 0.3 : Math.min(1, t / 0.08),
      transform: [
        { translateX: s.x0 + (s.x1 - s.x0) * e - s.size / 2 },
        { translateY: s.y0 + (s.y1 - s.y0) * e - s.size / 2 },
        { rotate: `${s.spin * t}rad` },
        { scale: grow },
      ],
    };
  });
  return (
    <Animated.View style={[styles.star, { width: s.size, height: s.size }, style]}>
      <StarArt size={s.size} color={fillBaseColor(s.fill)} />
    </Animated.View>
  );
}

/** One star, drawn once. */
const StarArt = memo(function StarArt({ size, color }: { size: number; color: string }) {
  return (
    <Canvas style={{ width: size, height: size }}>
      <Group transform={[{ scale: size / GRID }]}>
        <Path path={STAR} color={color} />
        {/* A white edge, or an ink one around a very pale star so it still shows on the white page. */}
        <Path path={STAR} color={isVeryLight(color) ? colors.ink : '#FFFFFF'} style="stroke" strokeWidth={3.5} strokeJoin="round" />
      </Group>
    </Canvas>
  );
});

const styles = StyleSheet.create({ star: { position: 'absolute', left: 0, top: 0 } });
