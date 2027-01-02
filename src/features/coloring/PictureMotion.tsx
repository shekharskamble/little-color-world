import { useEffect, type ReactNode } from 'react';
import { type LayoutChangeEvent, type StyleProp, type ViewStyle } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withDelay, withTiming } from 'react-native-reanimated';

import { getTheme } from '@/content/registry';
import { MOTION_MS, MOTION_ORIGIN, motionFor, motionPose, type PictureMotion } from '@/engine/motion/pictureMotion';

/** The move a finished picture of this theme makes (the theme's `motion`, or the happy dance). */
export function themeMotion(themeId: string | undefined): PictureMotion {
  return motionFor(themeId ? getTheme(themeId)?.motion : undefined);
}

/**
 * Wraps a finished picture and plays its little move once each time `playKey` changes to a new number (the same key
 * that plays the confetti). It only moves the picture already drawn, on the UI thread, so it works for every page and
 * every activity with nothing per picture. Never plays with Reduce Motion on; never takes touches of its own.
 */
export function PictureMotionView({
  motion,
  playKey,
  delayMs = 0,
  style,
  children,
}: {
  motion: PictureMotion;
  playKey: number | null;
  /** Wait this long first, e.g. until a finished puzzle has grown to full size. */
  delayMs?: number;
  style?: StyleProp<ViewStyle>;
  children: ReactNode;
}) {
  const reduceMotion = useReducedMotion();
  const t = useSharedValue(1);
  const size = useSharedValue({ w: 0, h: 0 });
  useEffect(() => {
    if (playKey === null || reduceMotion) return;
    t.set(0);
    t.set(withDelay(delayMs, withTiming(1, { duration: MOTION_MS[motion], easing: Easing.linear })));
  }, [playKey, motion, reduceMotion, t, delayMs]);
  const moving = useAnimatedStyle(() => {
    const p = motionPose(motion, t.get());
    const { w, h } = size.get();
    return {
      transform: [{ translateX: p.x * w }, { translateY: p.y * h }, { rotate: `${p.rotate}rad` }, { scaleX: p.scaleX }, { scaleY: p.scaleY }],
    };
  });
  const onLayout = (e: LayoutChangeEvent) => size.set({ w: e.nativeEvent.layout.width, h: e.nativeEvent.layout.height });
  return (
    <Animated.View style={[style, { transformOrigin: MOTION_ORIGIN[motion] === 'bottom' ? 'bottom' : 'center' }, moving]} onLayout={onLayout}>
      {children}
    </Animated.View>
  );
}
