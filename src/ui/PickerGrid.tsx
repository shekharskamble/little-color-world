import { Children, useState, type ReactNode } from 'react';
import { ScrollView, StyleSheet, View, type LayoutChangeEvent } from 'react-native';

import { useCompact } from './compact';
import { COMPACT_GAP, COMPACT_PAD_TOP, PICKER_GAP as GAP, PICKER_PAD_TOP as PAD_TOP, pickerCardSize } from './pickerLayout';

type Props = {
  /** Most of the width a card may take, as a share (0.27 for three across). */
  share?: number;
  /** Cards with a name pill under them take a little more height per row. */
  labeled?: boolean;
  children: ReactNode;
};

/**
 * The picture pickers' grid (docs/UX.md "Pickers"), used by every list including Color's themes and pictures: cards
 * three across, 4:3, made a little flatter (or narrower on a short screen)
 * so a strip of the next row always shows at the bottom (on a big iPad three full rows looked like everything). That strip
 * is the only hint that it scrolls: the glide down and back on opening was removed (owner 2026-12-05).
 * Each child is one card; give it `width: '100%', height: '100%'`.
 */
export function PickerGrid({ share = 0.27, labeled = false, children }: Props) {
  const [box, setBox] = useState({ w: 0, h: 0 });

  // Three across; flatter, or on a short screen narrower, so a strip of the next row always shows (pickerLayout.ts).
  // A phone in landscape: one row and half the next (pickerLayout.ts); the iPad as before.
  const compact = useCompact();
  const { width, height } = pickerCardSize(box.w, box.h, share, labeled, compact);

  const onLayout = (e: LayoutChangeEvent) => setBox({ w: e.nativeEvent.layout.width, h: e.nativeEvent.layout.height });
  return (
    <ScrollView
      style={styles.scroll}
      contentContainerStyle={[styles.grid, compact && styles.gridCompact]}
      showsVerticalScrollIndicator={false}
      onLayout={onLayout}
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
  gridCompact: { gap: COMPACT_GAP, paddingTop: COMPACT_PAD_TOP, paddingBottom: 16 },
});
