import { useEffect, useLayoutEffect, useRef, type ReactNode } from 'react';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';
import Animated, { useAnimatedStyle, useSharedValue, withSpring, withTiming } from 'react-native-reanimated';

import type { Point } from '@/engine/geometry/path';

type Props = {
  /** Where the card rests, in its parent's points. A change (a new round) moves it there. */
  x: number;
  y: number;
  width: number;
  height: number;
  /** A placed card no longer moves. */
  locked?: boolean;
  /** Called when the finger lifts, with the card's centre; returns where it should rest now (null: back where it was). */
  onDrop: (centre: Point) => Point | null;
  children: ReactNode;
};

const SPRING = { damping: 18, stiffness: 220 };

/**
 * A card a child can pick up and drop (Shadow Match, Picture Puzzle). It follows the finger, lifts a little while held,
 * and when let go glides to wherever `onDrop` says: its new home, or back.
 */
export function Draggable({ x, y, width, height, locked = false, onDrop, children }: Props) {
  // The resting place lives in shared values too, so a drop can move it and start the glide in the same frame.
  const baseX = useSharedValue(x);
  const baseY = useSharedValue(y);
  const tx = useSharedValue(0);
  const ty = useSharedValue(0);
  const lift = useSharedValue(0);
  const dragging = useRef(false);

  const latest = useRef({ locked, onDrop });
  useLayoutEffect(() => {
    latest.current = { locked, onDrop };
  });
  useEffect(() => {
    if (dragging.current) return;
    baseX.set(x);
    baseY.set(y);
  }, [x, y, baseX, baseY]);

  const pan = usePanGesture({
    minDistance: 0,
    maxPointers: 1,
    runOnJS: true,
    onBegin: () => {
      if (latest.current.locked) return;
      dragging.current = true;
      lift.set(withTiming(1, { duration: 120 }));
    },
    onUpdate: (e) => {
      if (!dragging.current) return;
      tx.set(e.translationX);
      ty.set(e.translationY);
    },
    onFinalize: () => {
      if (!dragging.current) return;
      dragging.current = false;
      const atX = baseX.get() + tx.get();
      const atY = baseY.get() + ty.get();
      const to = latest.current.onDrop({ x: atX + width / 2, y: atY + height / 2 }) ?? { x: baseX.get(), y: baseY.get() };
      // Rest at the new place, starting from where the card is now, and glide in.
      baseX.set(to.x);
      baseY.set(to.y);
      tx.set(atX - to.x);
      ty.set(atY - to.y);
      tx.set(withSpring(0, SPRING));
      ty.set(withSpring(0, SPRING));
      lift.set(withTiming(0, { duration: 160 }));
    },
  });

  const style = useAnimatedStyle(() => ({
    position: 'absolute',
    left: baseX.get() + tx.get(),
    top: baseY.get() + ty.get(),
    width,
    height,
    zIndex: lift.get() > 0 ? 10 : 1,
    transform: [{ scale: 1 + lift.get() * 0.06 }],
  }));

  return (
    <GestureDetector gesture={pan}>
      <Animated.View style={style}>{children}</Animated.View>
    </GestureDetector>
  );
}
