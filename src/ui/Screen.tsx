import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useCompact } from './compact';
import { SunnyBackdrop, type Scenery } from './SunnyBackdrop';

const PAD = 24;
/** On a phone in landscape (compact.ts): every point of height counts. */
const COMPACT_PAD = 10;
/** With `overHomeBar`: the margin left at the bottom edge, below the content. */
const HOME_BAR_MARGIN = 6;

/**
 * Every screen sits on the Sunny Meadow backdrop; `sky` is the quieter variant for the canvas. `overlay` is drawn
 * edge to edge above everything, ignoring the safe-area padding (celebration stars). `bottomPadding` replaces the
 * usual padding below the content (inside the safe area, so nothing reaches the home indicator).
 *
 * The safe area is padding from `useSafeAreaInsets`, known on the first render (Expo Router passes the window's
 * metrics to its SafeAreaProvider). The native SafeAreaView added it a frame late, so content laid out once at full
 * height and then shrank: picker cards visibly got smaller after appearing (owner report 2026-12-05).
 */
export function Screen({
  children,
  scenery = 'full',
  overlay,
  bottomPadding,
  overHomeBar = false,
}: {
  children: ReactNode;
  scenery?: Scenery;
  overlay?: ReactNode;
  bottomPadding?: number;
  /**
   * Let the content reach down into the home bar's strip, keeping only a thin margin (phone canvases, docs/IPHONE.md:
   * owner 2026-12-24, "a space below canvas"). The home bar then sits over the content's bottom edge.
   */
  overHomeBar?: boolean;
}) {
  const insets = useSafeAreaInsets();
  const pad = useCompact() ? COMPACT_PAD : PAD;
  return (
    <View style={styles.root}>
      <SunnyBackdrop variant={scenery} />
      <View
        style={[
          styles.root,
          {
            paddingTop: insets.top + pad,
            paddingBottom: overHomeBar ? HOME_BAR_MARGIN : insets.bottom + (bottomPadding ?? pad),
            paddingLeft: insets.left + pad,
            paddingRight: insets.right + pad,
          },
        ]}
      >
        {children}
      </View>
      {overlay}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
});
