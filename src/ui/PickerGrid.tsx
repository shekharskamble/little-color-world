import { useFocusEffect } from 'expo-router';
import { Children, useCallback, useRef, useState, type ReactNode } from 'react';
import { ScrollView, StyleSheet, View, type LayoutChangeEvent, type ScrollViewInstance } from 'react-native';
import { useReducedMotion } from 'react-native-reanimated';

const GAP = 32;
const PAD_TOP = 16;
/** Rows in view: a third of a row peeks out at the bottom, so children can see there is more (owner 2026-11-29). */
const ROWS_IN_VIEW = 3.35;
/** The flattest a card gets (width / height). */
const FLATTEST = 1.8;
/** Room under a card for its name pill (CatalogCard's outer padding). */
const PILL = 23;
/** The nudge on opening: how far the grid glides down before coming back, and when. */
const NUDGE = 70;
const NUDGE_AFTER_MS = 450;
const NUDGE_BACK_MS = 420;

type Props = {
  /** Most of the width a card may take, as a share (0.27 for three across). */
  share?: number;
  /** Cards with a name pill under them take a little more height per row. */
  labeled?: boolean;
  children: ReactNode;
};

/**
 * The picture pickers' grid (docs/UX.md "Pickers"): cards three across, 4:3, made a little flatter on a tall screen
 * so a strip of the next row always shows at the bottom (on a big iPad three full rows looked like everything). When it opens
 * and there is more below, it glides down a little and back, once, to show it scrolls (skipped with Reduce Motion).
 * Each child is one card; give it `width: '100%', height: '100%'`.
 */
export function PickerGrid({ share = 0.27, labeled = false, children }: Props) {
  const [box, setBox] = useState({ w: 0, h: 0 });
  const [contentH, setContentH] = useState(0);
  const scroller = useRef<ScrollViewInstance>(null);
  const nudged = useRef(false);
  const still = useReducedMotion();

  // Always three across at the usual width; on a tall screen the cards get a little flatter (4:3 down to 1.8:1) so the
  // next row shows.
  const width = Math.max(0, box.w * share);
  const fits = (box.h - PAD_TOP) / ROWS_IN_VIEW - GAP - (labeled ? PILL : 0);
  const height = Math.max(width / FLATTEST, Math.min(width * (3 / 4), fits)) + (labeled ? PILL : 0);

  // Once per visit, after the cards are laid out: a little glide down and back if there is more to see.
  const more = contentH > box.h + 1;
  useFocusEffect(
    useCallback(() => {
      if (still || !more || nudged.current) return;
      nudged.current = true;
      let back: ReturnType<typeof setTimeout> | undefined;
      let down = false;
      const start = setTimeout(() => {
        down = true;
        scroller.current?.scrollTo({ y: NUDGE, animated: true });
        back = setTimeout(() => scroller.current?.scrollTo({ y: 0, animated: true }), NUDGE_BACK_MS);
      }, NUDGE_AFTER_MS);
      // Re-run (the cards' layout settling) or leaving: whatever happens, the grid ends back at the top.
      return () => {
        clearTimeout(start);
        clearTimeout(back);
        if (down) scroller.current?.scrollTo({ y: 0, animated: true });
      };
    }, [still, more]),
  );

  const onLayout = (e: LayoutChangeEvent) => setBox({ w: e.nativeEvent.layout.width, h: e.nativeEvent.layout.height });
  return (
    <ScrollView
      ref={scroller}
      style={styles.scroll}
      contentContainerStyle={styles.grid}
      showsVerticalScrollIndicator={false}
      onLayout={onLayout}
      onContentSizeChange={(_, h) => setContentH(h)}
    >
      {width > 0 && Children.map(children, (child) => <View style={{ width, height }}>{child}</View>)}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scroll: { flex: 1 },
  grid: {
    flexGrow: 1,
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: GAP,
    alignContent: 'center',
    justifyContent: 'center',
    paddingTop: PAD_TOP,
    paddingBottom: 32,
  },
});
