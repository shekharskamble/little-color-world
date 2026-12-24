import { StyleSheet, Text, View } from 'react-native';

import { S } from '@/i18n';

import { useCompact } from './compact';
import { colors, roundedFont, shadow, tones } from './tokens';

/**
 * The pink NEW sticker on a card's top-right corner, tilted so it reads as "something special" without words. Used on
 * catalog cards and on the Home tiles (docs/UX.md "NEW badges").
 */
export function NewBadge() {
  const compact = useCompact();
  return (
    <View style={[styles.badge, compact && styles.badgeCompact]} pointerEvents="none">
      <Text style={[styles.text, compact && styles.textCompact]}>{S.badgeNew}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    position: 'absolute',
    top: -14,
    right: -14,
    paddingHorizontal: 14,
    height: 40,
    borderRadius: 20,
    borderWidth: 4,
    borderColor: colors.bgCard,
    backgroundColor: tones.pink.face,
    alignItems: 'center',
    justifyContent: 'center',
    transform: [{ rotate: '8deg' }],
    ...shadow,
  },
  // A phone in landscape (compact.ts): a smaller sticker for the smaller cards.
  badgeCompact: { top: -9, right: -9, paddingHorizontal: 9, height: 26, borderRadius: 13, borderWidth: 3 },
  textCompact: { fontSize: 12 },
  text: { fontFamily: roundedFont, fontSize: 18, fontWeight: '900', color: colors.bgCard, letterSpacing: 1 },
});
