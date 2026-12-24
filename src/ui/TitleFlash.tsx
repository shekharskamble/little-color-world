import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { FadeOut, useReducedMotion } from 'react-native-reanimated';

import { RainbowTitle } from './RainbowTitle';
import { colors } from './tokens';

/** How long the name stays before it fades. */
const SHOW_MS = 2200;

/**
 * A phone activity's name (docs/IPHONE.md: phones have no room for a title bar): shown over the top of the play area
 * when it opens, for a grown-up to read aloud, then it fades away. Never takes touches.
 */
export function TitleFlash({ title, subtitle }: { title: string; subtitle?: string }) {
  const [shown, setShown] = useState(true);
  const reduceMotion = useReducedMotion();
  useEffect(() => {
    const t = setTimeout(() => setShown(false), SHOW_MS);
    return () => clearTimeout(t);
  }, []);
  if (!shown) return null;
  return (
    <View style={styles.wrap} pointerEvents="none">
      <Animated.View exiting={reduceMotion ? undefined : FadeOut.duration(500)} style={styles.pill}>
        <RainbowTitle title={title} subtitle={subtitle} />
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { position: 'absolute', top: 10, left: 0, right: 0, alignItems: 'center', zIndex: 20 },
  pill: { backgroundColor: colors.bgCard, borderRadius: 22, paddingHorizontal: 18, paddingVertical: 6, opacity: 0.96 },
});
