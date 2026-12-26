import { useRef, useState, type ReactNode } from 'react';
import { ScrollView, StyleSheet, View, type ScrollViewInstance, type NativeScrollEvent, type NativeSyntheticEvent, type StyleProp, type ViewStyle } from 'react-native';

import { S } from '@/i18n';
import { Icon } from '@/ui/Icon';
import { Tappable } from '@/ui/Tappable';
import { colors } from '@/ui/tokens';

import { arrowTarget, arrowsFor, type BoardScroll } from './boardScroll';

type Props = {
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
  contentContainerStyle?: StyleProp<ViewStyle>;
  /** Height of each arrow tab. Its touch area reaches `hitSlop` further on every side. */
  arrowHeight: number;
  iconSize: number;
  hitSlop: number;
  /** The board's colour, so the tabs read as part of the board while balls scroll under them. */
  tint: string;
  /** The board's border colour, for the line between a tab and the balls. */
  edge: string;
};

/**
 * The paint board's scrolling column with an up and a down arrow (owner request 2026-12-26: "so kids know there are more
 * colours"). Each arrow shows only while there is more that way (boardScroll.ts) and smoothly scrolls most of a board
 * per tap. Dragging the board still works as before.
 */
export function BoardScrollView({ children, style, contentContainerStyle, arrowHeight, iconSize, hitSlop, tint, edge }: Props) {
  const ref = useRef<ScrollViewInstance>(null);
  const [scroll, setScroll] = useState<BoardScroll>({ y: 0, content: 0, view: 0 });
  const arrows = arrowsFor(scroll);

  const onScroll = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    const y = e.nativeEvent.contentOffset.y;
    setScroll((s) => (Math.abs(s.y - y) < 1 ? s : { ...s, y }));
  };
  // Always a smooth scroll, even with Reduce Motion on: iOS itself still animates scrolling then (owner 2026-12-26).
  const go = (dir: 'up' | 'down') => ref.current?.scrollTo({ y: arrowTarget(scroll, dir), animated: true });

  const tab = (dir: 'up' | 'down') => (
    <Tappable
      accessibilityRole="button"
      accessibilityLabel={dir === 'up' ? S.say.moreAbove : S.say.moreBelow}
      hitSlop={hitSlop}
      onPress={() => go(dir)}
      style={[styles.tab, dir === 'up' ? styles.top : styles.bottom, { height: arrowHeight, backgroundColor: tint, borderColor: edge }]}
    >
      <Icon name={dir} size={iconSize} color={colors.ink} strokeWidth={8} />
    </Tappable>
  );

  return (
    <View style={[styles.wrap, style]}>
      <ScrollView
        ref={ref}
        style={styles.fill}
        contentContainerStyle={contentContainerStyle}
        showsVerticalScrollIndicator={false}
        scrollEventThrottle={32}
        onScroll={onScroll}
        onLayout={(e) => {
          const view = e.nativeEvent.layout.height;
          setScroll((s) => ({ ...s, view }));
        }}
        onContentSizeChange={(_, content) => setScroll((s) => ({ ...s, content }))}
      >
        {children}
      </ScrollView>
      {arrows.up && tab('up')}
      {arrows.down && tab('down')}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { flex: 1 },
  fill: { flex: 1 },
  // Solid and edge to edge (the board's rounded frame clips the corners), with a line on the inner side, so the balls
  // slide cleanly under it and none shows through or beside it (owner 2026-12-26).
  tab: { position: 'absolute', left: 0, right: 0, alignItems: 'center', justifyContent: 'center' },
  top: { top: 0, borderBottomWidth: 2 },
  bottom: { bottom: 0, borderTopWidth: 2 },
});
