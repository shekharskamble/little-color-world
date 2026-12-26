import { useRef, useState, type ReactNode } from 'react';
import { ScrollView, StyleSheet, View, type ScrollViewInstance, type NativeScrollEvent, type NativeSyntheticEvent, type StyleProp, type ViewStyle } from 'react-native';

import { S } from '@/i18n';
import { Icon } from '@/ui/Icon';
import { Tappable } from '@/ui/Tappable';
import { colors } from '@/ui/tokens';

import { arrowTarget, arrowsFor, windowHeight, type BoardScroll } from './boardScroll';

type Props = {
  children: ReactNode;
  /** The balls' column: no vertical padding, so ball slots line up with the window and the snap points. */
  contentContainerStyle?: StyleProp<ViewStyle>;
  /** One ball's height plus the gap to the next: the window and every scroll are whole multiples of it. */
  slot: number;
  /** Height of each arrow row. Its touch area reaches `hitSlop` further on every side. */
  arrowHeight: number;
  iconSize: number;
  hitSlop: number;
  /** The board's border colour, for the line between an arrow row and the balls. */
  edge: string;
};

/**
 * The paint board's scrolling column with an up and a down arrow (owner request 2026-12-26: "so kids know there are more
 * colours"). The arrows have their own rows and always show (greyed out when there is no more that way); the window is a
 * whole number of balls tall and stops on whole balls, so no ball is ever shown cut off at rest (owner: "I still see
 * cropping"). An arrow smoothly scrolls most of a window per tap.
 */
export function BoardScrollView({ children, contentContainerStyle, slot, arrowHeight, iconSize, hitSlop, edge }: Props) {
  const ref = useRef<ScrollViewInstance>(null);
  const [available, setAvailable] = useState(0);
  const view = windowHeight(available, slot);
  const [scroll, setScroll] = useState<Omit<BoardScroll, 'view'>>({ y: 0, content: 0 });
  const state = { ...scroll, view };
  const arrows = arrowsFor(state);

  const onScroll = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    const y = e.nativeEvent.contentOffset.y;
    setScroll((s) => (Math.abs(s.y - y) < 1 ? s : { ...s, y }));
  };
  // Always a smooth scroll, even with Reduce Motion on: iOS itself still animates scrolling then (owner 2026-12-26).
  const go = (dir: 'up' | 'down') => ref.current?.scrollTo({ y: arrowTarget(state, dir, slot), animated: true });

  // Both arrows always show; one with nothing more its way is greyed out and does nothing (owner 2026-12-26: "don't hide
  // the arrows, disable them"), so the board always looks the same and children learn where the arrows are.
  const row = (dir: 'up' | 'down') => {
    const enabled = arrows[dir];
    return (
      <Tappable
        accessibilityRole="button"
        accessibilityLabel={dir === 'up' ? S.say.moreAbove : S.say.moreBelow}
        accessibilityState={{ disabled: !enabled }}
        disabled={!enabled}
        hitSlop={hitSlop}
        onPress={() => go(dir)}
        style={[styles.row, { height: arrowHeight, borderColor: edge }, dir === 'up' ? styles.rowTop : styles.rowBottom]}
      >
        <View style={!enabled && styles.off}>
          <Icon name={dir} size={iconSize} color={colors.ink} strokeWidth={8} />
        </View>
      </Tappable>
    );
  };

  return (
    <View style={styles.wrap}>
      {row('up')}
      <View style={styles.middle} onLayout={(e) => setAvailable(e.nativeEvent.layout.height)}>
        <ScrollView
          ref={ref}
          style={{ height: view, flexGrow: 0 }}
          contentContainerStyle={contentContainerStyle}
          showsVerticalScrollIndicator={false}
          snapToInterval={slot}
          decelerationRate="fast"
          scrollEventThrottle={32}
          onScroll={onScroll}
          onContentSizeChange={(_, content) => setScroll((s) => ({ ...s, content }))}
        >
          {children}
        </ScrollView>
      </View>
      {row('down')}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { flex: 1 },
  // The leftover below a whole number of balls is split above and below the window.
  middle: { flex: 1, justifyContent: 'center' },
  row: { alignItems: 'center', justifyContent: 'center', borderColor: 'transparent' },
  rowTop: { borderBottomWidth: 2 },
  rowBottom: { borderTopWidth: 2 },
  // A greyed-out arrow, like the phone's style button when a tool has no styles.
  off: { opacity: 0.25 },
});
