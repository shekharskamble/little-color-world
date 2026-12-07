import { StyleSheet, Text, View } from 'react-native';

import { Tappable } from './Tappable';
import { colors, roundedFont } from './tokens';

/**
 * How big a game is: a row of round number buttons, the chosen one filled (Picture Puzzle's pieces, Memory Pairs'
 * cards, Shadow Match's pictures; docs/UX.md "Games"). Picking a size starts a new game at that size.
 */
export function SizePicker<N extends number>({
  sizes,
  value,
  onPick,
  label,
}: {
  sizes: readonly N[];
  value: N;
  onPick: (n: N) => void;
  /** What VoiceOver reads for a button, such as "6 pieces". */
  label: (n: N) => string;
}) {
  return (
    <View style={styles.row}>
      {sizes.map((n) => (
        <Tappable
          key={n}
          accessibilityRole="button"
          accessibilityLabel={label(n)}
          accessibilityState={{ selected: n === value }}
          onPress={() => onPick(n)}
          style={[styles.size, n === value && styles.on]}
        >
          <Text style={[styles.text, n === value && styles.textOn]}>{n}</Text>
        </Tappable>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: 10 },
  size: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: colors.bgCard,
    borderWidth: 4,
    borderColor: colors.sand,
    alignItems: 'center',
    justifyContent: 'center',
  },
  on: { backgroundColor: '#F28C6B', borderColor: '#C4572E' },
  text: { fontFamily: roundedFont, fontSize: 28, fontWeight: '900', color: colors.ink },
  textOn: { color: '#FFFFFF' },
});
