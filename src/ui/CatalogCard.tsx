import type { ReactNode } from 'react';
import { StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';

import { useCompact } from './compact';
import { Icon } from './Icon';
import { NewBadge } from './NewBadge';
import { colors, roundedFont, shadow, tones } from './tokens';
import { Tappable } from './Tappable';
import { S } from '@/i18n';

type Props = {
  label: string;
  /** Hide the name pill (e.g. page tiles); `label` still names the card for VoiceOver. */
  hideLabel?: boolean;
  /** The picture fills the card up to its border, with no white margin (page tiles). */
  bleed?: boolean;
  accent: string;
  onPress: () => void;
  /** The picture; without it the card shows an empty image slot (artwork pending). */
  children?: ReactNode;
  /** Shows a NEW badge on the top corner (pictures that just downloaded, docs/CONTENT_DELIVERY.md). */
  isNew?: boolean;
  /** Shows a green check sticker on the top corner (a finished tracing). */
  done?: boolean;
  style?: StyleProp<ViewStyle>;
};

const PILL_HEIGHT = 46;
/** On a phone: matches COMPACT_PILL in pickerLayout.ts (half of it sits below the card). */
const COMPACT_PILL_HEIGHT = 28;

/**
 * Catalog tile (docs/UX.md, "Sunny Meadow"): a white card with a thick accent
 * border and a name pill sitting on the bottom edge. The picture carries the
 * meaning for children; the pill is a friendly caption for grown-ups.
 */
export function CatalogCard({ label, hideLabel = false, bleed = false, accent, onPress, children, isNew = false, done = false, style }: Props) {
  // A phone in landscape (compact.ts): thinner frame, smaller pill and badges; the iPad card is unchanged.
  const c = useCompact();
  return (
    <Tappable
      accessibilityRole="button"
      accessibilityLabel={isNew ? S.say.isNew(label) : done ? S.say.isDone(label) : label}
      onPress={onPress}
      style={[!hideLabel && (c ? styles.outerCompact : styles.outer), style]}
    >
      {({ pressed }) => (
        <View
          style={[
            styles.card,
            c && styles.cardCompact,
            hideLabel && (c ? styles.cardNoPillCompact : styles.cardNoPill),
            bleed && styles.cardBleed,
            { borderColor: accent, transform: [{ scale: pressed ? 0.96 : 1 }] },
          ]}
        >
          <View style={[styles.picture, c && styles.pictureCompact, bleed && (c ? styles.pictureBleedCompact : styles.pictureBleed)]}>
            {children ?? (
              <View style={[styles.emptySlot, { borderColor: accent }]}>
                <Icon name="gallery" size={c ? 32 : 56} color={accent} strokeWidth={4} />
              </View>
            )}
          </View>
          {!hideLabel && (
            <View style={[styles.pill, c && styles.pillCompact, { backgroundColor: accent }]}>
              <Text style={[styles.pillText, c && styles.pillTextCompact]} numberOfLines={1}>
                {label}
              </Text>
            </View>
          )}
          {isNew && <NewBadge />}
          {done && !isNew && (
            <View style={[styles.doneBadge, c && styles.doneBadgeCompact]}>
              <Icon name="check" size={c ? 18 : 30} color={colors.bgCard} strokeWidth={c ? 4 : 6} />
            </View>
          )}
        </View>
      )}
    </Tappable>
  );
}

const styles = StyleSheet.create({
  outer: { paddingBottom: PILL_HEIGHT / 2 },
  outerCompact: { paddingBottom: COMPACT_PILL_HEIGHT / 2 },
  card: {
    flex: 1,
    backgroundColor: colors.bgCard,
    borderWidth: 6,
    borderRadius: 28,
    padding: 14,
    paddingBottom: PILL_HEIGHT / 2 + 6,
    ...shadow,
  },
  cardNoPill: { paddingBottom: 14 },
  cardCompact: { borderWidth: 4, borderRadius: 18, padding: 6, paddingBottom: COMPACT_PILL_HEIGHT / 2 + 4 },
  cardNoPillCompact: { paddingBottom: 6 },
  pictureCompact: { borderRadius: 12 },
  pictureBleedCompact: { borderRadius: 14 },
  pillCompact: { bottom: -COMPACT_PILL_HEIGHT / 2 - 2, height: COMPACT_PILL_HEIGHT, borderRadius: COMPACT_PILL_HEIGHT / 2, borderWidth: 3, paddingHorizontal: 10 },
  pillTextCompact: { fontSize: 13 },
  doneBadgeCompact: { top: -9, right: -9, width: 32, height: 32, borderRadius: 16, borderWidth: 3 },
  cardBleed: { padding: 0, paddingBottom: 0 },
  picture: { flex: 1, borderRadius: 18, overflow: 'hidden', alignItems: 'center', justifyContent: 'center' },
  // Rounds with the card's inner edge (28 radius minus the 6 pt border).
  pictureBleed: { borderRadius: 22 },
  emptySlot: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    borderRadius: 18,
    borderWidth: 3,
    borderStyle: 'dashed',
    opacity: 0.45,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pill: {
    position: 'absolute',
    alignSelf: 'center',
    bottom: -PILL_HEIGHT / 2 - 3,
    height: PILL_HEIGHT,
    minWidth: '52%',
    paddingHorizontal: 22,
    borderRadius: PILL_HEIGHT / 2,
    borderWidth: 4,
    borderColor: colors.bgCard,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pillText: { fontFamily: roundedFont, fontSize: 22, fontWeight: '800', color: colors.bgCard, letterSpacing: 0.3 },
  doneBadge: {
    position: 'absolute',
    top: -14,
    right: -14,
    width: 52,
    height: 52,
    borderRadius: 26,
    borderWidth: 4,
    borderColor: colors.bgCard,
    backgroundColor: tones.green.face,
    alignItems: 'center',
    justifyContent: 'center',
    ...shadow,
  },
});
