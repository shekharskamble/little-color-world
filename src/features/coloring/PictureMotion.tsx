import { useEffect, useState, type ReactNode } from 'react';
import { StyleSheet, View, type LayoutChangeEvent, type StyleProp, type ViewStyle } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withDelay, withTiming } from 'react-native-reanimated';

import { getTheme } from '@/content/registry';
import { S } from '@/i18n';
import { IconButton } from '@/ui/IconButton';
import { MOTION_MS, MOTION_ORIGIN, motionFor, motionPose, type PictureMotion } from '@/engine/motion/pictureMotion';

/** The move a finished picture of this theme makes (the theme's `motion`, or the happy dance). */
export function themeMotion(themeId: string | undefined): PictureMotion {
  return motionFor(themeId ? getTheme(themeId)?.motion : undefined);
}

/**
 * Wraps a finished picture and plays its little move once each time `playKey` changes to a new number (the same key
 * that plays the confetti). It only moves the picture already drawn, on the UI thread, so it works for every page and
 * every activity with nothing per picture. Never plays with Reduce Motion on.
 *
 * With `replayable`, once the move has played a small button in the top-left corner plays it again (owner 2027-01-02:
 * the child starts it; a tap on the picture itself still colours). The button stays still while the picture moves.
 */
export function PictureMotionView({
  motion,
  playKey,
  delayMs = 0,
  replayable = false,
  style,
  children,
}: {
  motion: PictureMotion;
  playKey: number | null;
  /** Wait this long first, e.g. until a finished puzzle has grown to full size. */
  delayMs?: number;
  /** Show the "move again" button after the first move (single-picture activities; the games' wave has none). */
  replayable?: boolean;
  style?: StyleProp<ViewStyle>;
  children: ReactNode;
}) {
  const reduceMotion = useReducedMotion();
  const t = useSharedValue(1);
  const size = useSharedValue({ w: 0, h: 0 });
  // The last finish seen (playKey goes back to null when the confetti ends) and how often the button was tapped.
  const [played, setPlayed] = useState<number | null>(null);
  if (playKey !== null && playKey !== played) setPlayed(playKey);
  const [replays, setReplays] = useState(0);
  useEffect(() => {
    if (played === null || reduceMotion) return;
    t.set(0);
    // Only the first move waits (a puzzle grows first); a replay starts at once.
    t.set(withDelay(replays === 0 ? delayMs : 0, withTiming(1, { duration: MOTION_MS[motion], easing: Easing.linear })));
  }, [played, replays, motion, reduceMotion, t, delayMs]);
  const moving = useAnimatedStyle(() => {
    const p = motionPose(motion, t.get());
    const { w, h } = size.get();
    return {
      transform: [{ translateX: p.x * w }, { translateY: p.y * h }, { rotate: `${p.rotate}rad` }, { scaleX: p.scaleX }, { scaleY: p.scaleY }],
    };
  });
  const onLayout = (e: LayoutChangeEvent) => size.set({ w: e.nativeEvent.layout.width, h: e.nativeEvent.layout.height });
  const picture = (
    <Animated.View style={[styles.fill, { transformOrigin: MOTION_ORIGIN[motion] === 'bottom' ? 'bottom' : 'center' }, moving]} onLayout={onLayout}>
      {children}
    </Animated.View>
  );
  return (
    <View style={style}>
      {picture}
      {replayable && played !== null && !reduceMotion && (
        <View style={styles.again}>
          <IconButton icon="moveAgain" tone="yellow" diameter={64} compactDiameter={48} accessibilityLabel={S.say.moveAgain} onPress={() => setReplays((n) => n + 1)} />
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  // Top left, away from the zoom button (bottom left) and the finish tick (bottom right).
  again: { position: 'absolute', left: 14, top: 14 },
});
