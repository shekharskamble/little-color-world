import { useEffect, useState, type ReactNode } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withTiming } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { Icon } from '@/ui/Icon';
import { Tappable } from '@/ui/Tappable';

const HALF_MS = 130;

type Props = {
  faceUp: boolean;
  /** The face (a picture). */
  children: ReactNode;
  onPress: () => void;
  accessibilityLabel: string;
  style?: StyleProp<ViewStyle>;
  /** The back's colour. */
  back: string;
  /** The star on the back, points. */
  starSize?: number;
};

/** A card that turns over: it narrows to an edge, swaps sides, and widens again (a still swap with reduced motion). */
export function FlipCard({ faceUp, children, onPress, accessibilityLabel, style, back, starSize = 64 }: Props) {
  const [shown, setShown] = useState(faceUp);
  const width = useSharedValue(1);
  const still = useReducedMotion();

  useEffect(() => {
    if (faceUp === shown || still) return;
    width.set(
      withTiming(0, { duration: HALF_MS }, (finished) => {
        if (finished) scheduleOnRN(setShown, faceUp);
      }),
    );
  }, [faceUp, shown, still, width]);
  useEffect(() => {
    width.set(withTiming(1, { duration: still ? 0 : HALF_MS }));
  }, [shown, still, width]);

  const turn = useAnimatedStyle(() => ({ transform: [{ scaleX: width.get() }] }));
  // With reduced motion the side just changes; otherwise it changes at the halfway point of the turn.
  const up = still ? faceUp : shown;
  return (
    <Tappable accessibilityRole="button" accessibilityLabel={accessibilityLabel} onPress={onPress} style={style}>
      <Animated.View style={[styles.card, turn, up ? styles.face : { backgroundColor: back }]}>
        {up ? (
          children
        ) : (
          <View style={styles.backMark}>
            <Icon name="star" size={starSize} color="#FFFFFF" />
          </View>
        )}
      </Animated.View>
    </Tappable>
  );
}

const styles = StyleSheet.create({
  card: {
    flex: 1,
    borderRadius: 24,
    borderWidth: 4,
    borderColor: '#FFFFFF',
    overflow: 'hidden',
    shadowColor: '#2A2733',
    shadowOpacity: 0.15,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 3 },
  },
  face: { backgroundColor: '#FFFFFF', borderColor: '#F3E4BF' },
  backMark: { flex: 1, alignItems: 'center', justifyContent: 'center' },
});
