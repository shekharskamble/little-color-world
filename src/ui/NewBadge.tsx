import { StyleSheet, Text, View } from 'react-native';

import { S } from '@/i18n';

import { colors, roundedFont, shadow, tones } from './tokens';

/**
 * The pink NEW sticker on a card's top-right corner, tilted so it reads as "something special" without words. Used on
 * catalog cards and on the Home tiles (docs/UX.md "NEW badges").
 */
export function NewBadge() {
  return (
    <View style={styles.badge} pointerEvents="none">
      <Text style={styles.text}>{S.badgeNew}</Text>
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
  text: { fontFamily: roundedFont, fontSize: 18, fontWeight: '900', color: colors.bgCard, letterSpacing: 1 },
});
