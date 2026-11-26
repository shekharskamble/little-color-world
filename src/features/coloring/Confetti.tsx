import { Canvas, Group, Skia, Skottie, type SkSkottieAnimation } from '@shopify/react-native-skia';
import { useEffect, useState } from 'react';
import { StyleSheet, View, type LayoutChangeEvent } from 'react-native';
import { Easing, useSharedValue, withTiming } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

// The owner's LottieFiles confetti, with its spin expressions baked into keyframes (tools/art/bake-lottie.ts): Skottie
// does not run expressions.
import confettiJson from '../../../assets/animations/coloring-confetti.json';

let confetti: SkSkottieAnimation | null = null;
/** Parsed once, on first use. */
function animation(): SkSkottieAnimation {
  confetti ??= Skia.Skottie.Make(JSON.stringify(confettiJson));
  return confetti;
}

/**
 * The whole-picture celebration: confetti and ribbons over the screen, played once (Skia's Lottie player, Skottie).
 * A new `playKey` plays it again; `onDone` runs when it ends. Never takes touches.
 */
export function ConfettiLayer({ playKey, onDone }: { playKey: number | null; onDone: () => void }) {
  const [size, setSize] = useState<{ width: number; height: number } | null>(null);
  if (playKey === null) return null;
  const onLayout = (e: LayoutChangeEvent) => setSize({ width: e.nativeEvent.layout.width, height: e.nativeEvent.layout.height });
  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none" onLayout={onLayout}>
      {size && (
        <Canvas style={StyleSheet.absoluteFill}>
          <Play key={playKey} width={size.width} height={size.height} onDone={onDone} />
        </Canvas>
      )}
    </View>
  );
}

function Play({ width, height, onDone }: { width: number; height: number; onDone: () => void }) {
  const anim = animation();
  const frame = useSharedValue(0);
  useEffect(() => {
    const frames = anim.duration() * anim.fps();
    frame.set(
      withTiming(frames - 1, { duration: anim.duration() * 1000, easing: Easing.linear }, (finished) => {
        if (finished) scheduleOnRN(onDone);
      }),
    );
  }, [anim, frame, onDone]);
  // Cover the screen, centred: the animation is a wide 16:9 scene and the confetti should reach every edge.
  const { width: w, height: h } = anim.size();
  const scale = Math.max(width / w, height / h);
  const transform = [{ translateX: (width - w * scale) / 2 }, { translateY: (height - h * scale) / 2 }, { scale }];
  return (
    <Group transform={transform}>
      <Skottie animation={anim} frame={frame} />
    </Group>
  );
}
