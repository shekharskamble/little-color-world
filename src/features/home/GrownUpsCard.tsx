import { StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';

import { S } from '@/i18n';
import { Icon } from '@/ui/Icon';
import { Tappable } from '@/ui/Tappable';
import { ToyButton } from '@/ui/ToyButton';
import { colors, roundedFont, tones } from '@/ui/tokens';

/**
 * Home's quiet card for grown-ups (docs/UX.md "For grown-ups card"): it opens the gate, then Settings. No picture, colour
 * or movement to draw a child in. It never mentions reviews: Apple allows no review prompt but its own (5.6.1).
 */
export function GrownUpsCard({ onPress, onHide }: { onPress: () => void; onHide: () => void }) {
  return (
    <View style={styles.card}>
      <ToyButton
        accessibilityLabel={`${S.grownUps.title}. ${S.grownUps.detail}`}
        onPress={onPress}
        borderRadius={28}
        style={styles.fill}
        contentStyle={styles.face}
      >
        <View style={styles.badge}>
          <Icon name="lock" size={26} color="#FFFFFF" strokeWidth={4.5} />
        </View>
        <View style={styles.words}>
          <Text style={styles.title} numberOfLines={1} adjustsFontSizeToFit>
            {S.grownUps.title}
          </Text>
          <Text style={styles.detail} numberOfLines={1} adjustsFontSizeToFit>
            {S.grownUps.detail}
          </Text>
        </View>
      </ToyButton>
      {/* Beside the button, not inside it, so VoiceOver reaches both. */}
      <Tappable accessibilityRole="button" accessibilityLabel={S.grownUps.hide} onPress={onHide} hitSlop={8} style={styles.close}>
        <Icon name="close" size={20} color={colors.inkSoft} strokeWidth={5} />
      </Tappable>
    </View>
  );
}

/** The phone's version: a small tag, since the tiles leave no room for a card (docs/IPHONE.md). */
export function GrownUpsTag({ onPress, wide = false, style }: { onPress: () => void; wide?: boolean; style?: StyleProp<ViewStyle> }) {
  return (
    <ToyButton
      accessibilityLabel={`${S.grownUps.title}. ${S.grownUps.detail}`}
      onPress={onPress}
      borderRadius={14}
      lip={4}
      hitSlop={6}
      style={[wide ? styles.pill : styles.tag, style]}
      contentStyle={styles.tagFace}
    >
      <Text style={[styles.tagText, wide && styles.pillText]} numberOfLines={wide ? 1 : 2} adjustsFontSizeToFit>
        {/* A hyphen that never breaks, so the tag reads For / grown-ups. */}
        {S.grownUps.title.replace('-', '\u2011')}
      </Text>
    </ToyButton>
  );
}

const CARD_HEIGHT = 80;
const styles = StyleSheet.create({
  card: { width: 540, height: CARD_HEIGHT },
  fill: { flex: 1 },
  face: { flexDirection: 'row', justifyContent: 'flex-start', gap: 14, paddingLeft: 14, paddingRight: 72, borderWidth: 3, borderColor: colors.sand },
  badge: {
    width: 48,
    height: 48,
    borderRadius: 24,
    borderBottomWidth: 4,
    borderBottomColor: tones.purple.lip,
    backgroundColor: tones.purple.face,
    alignItems: 'center',
    justifyContent: 'center',
  },
  words: { flex: 1 },
  title: { fontFamily: roundedFont, fontSize: 21, fontWeight: '900', color: colors.ink },
  detail: { fontSize: 15, color: colors.inkSoft },
  close: {
    position: 'absolute',
    right: 14,
    top: 14,
    width: 44,
    height: 44,
    borderRadius: 22,
    borderWidth: 2,
    borderColor: colors.sand,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tag: { width: 62, height: 44 },
  pill: { width: 170, height: 40 },
  tagFace: { paddingHorizontal: 2, borderWidth: 2, borderColor: colors.sand },
  tagText: { fontFamily: roundedFont, fontSize: 11, lineHeight: 14, fontWeight: '900', color: colors.ink, textAlign: 'center' },
  pillText: { fontSize: 14, lineHeight: 18 },
});
