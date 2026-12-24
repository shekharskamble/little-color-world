import { useState } from 'react';
import { Animated, StyleSheet, Text, View } from 'react-native';
import { useReducedMotion } from 'react-native-reanimated';

import { S } from '@/i18n';
import { isGateAnswer, makeGateQuestion, typeDigit } from '@/engine/parentalGate';

import { RAIL_BUTTON, useCompact } from './compact';
import { Icon } from './Icon';
import { IconButton } from './IconButton';
import { colors, roundedFont, size } from './tokens';
import { ToyButton } from './ToyButton';

type Props = {
  /** The line above the sum, saying what the answer unlocks (S.gate.toOpenSettings). */
  prompt: string;
  onPass: () => void;
  onCancel: () => void;
};

const ROWS = [
  [1, 2, 3],
  [4, 5, 6],
  [7, 8, 9],
  [0],
] as const;

/** The number keys: white toy buttons with the sand lip, as elsewhere in the app. */
const KEY_COLORS = { face: '#FFFFFF', lip: colors.sand };

/**
 * Grown-ups-only check before Settings and anything that leaves the app (docs/UX.md "Parental gate", App Store Kids
 * Category). A random two-digit addition or subtraction (src/engine/parentalGate.ts) with a number pad; a wrong answer shakes, clears and asks a new question. Drawn
 * over its parent (not a separate Modal), so it can sit inside a sheet.
 *
 * Styled in the app's Sunny Meadow look (owner 2026-12-05): a cream card with a sand lip, rounded type, toy-button keys,
 * question on the left and keypad on the right to suit landscape. Nothing on it is a picture a child would recognise,
 * and the words are for grown-ups.
 */
export function ParentalGate({ prompt, onPass, onCancel }: Props) {
  const [question, setQuestion] = useState(() => makeGateQuestion());
  const [typed, setTyped] = useState('');
  const [wrong, setWrong] = useState(false);
  const [shake] = useState(() => new Animated.Value(0));
  const reduceMotion = useReducedMotion();
  // A phone in landscape (compact.ts): smaller keys and text so the card and its close button fit the screen (owner
  // 2026-12-24: the close button was cropped). The iPad card is unchanged.
  const c = useCompact();

  const wobble = () => {
    if (reduceMotion) return;
    shake.setValue(0);
    Animated.sequence(
      [14, -12, 9, -6, 0].map((toValue) => Animated.timing(shake, { toValue, duration: 60, useNativeDriver: true })),
    ).start();
  };

  /** Removes the last digit typed. */
  const erase = () => {
    setWrong(false);
    setTyped((t) => t.slice(0, -1));
  };

  const press = (digit: number) => {
    const next = typeDigit(typed, digit);
    setWrong(false);
    if (isGateAnswer(question, next)) {
      onPass();
      return;
    }
    // Once as many digits as the answer has are typed and it is wrong, start again with a new question.
    if (next.length >= String(question.answer).length) {
      setWrong(true);
      setTyped('');
      setQuestion(makeGateQuestion());
      wobble();
      return;
    }
    setTyped(next);
  };

  const slots = String(question.answer).length;

  return (
    <View style={styles.backdrop} accessibilityViewIsModal>
      <Animated.View style={[styles.card, c && styles.cardC, { transform: [{ translateX: shake }] }]}>
        <View style={[styles.left, c && styles.leftC]}>
          <View style={[styles.lockBadge, c && styles.lockBadgeC]}>
            <Icon name="lock" size={c ? 26 : 40} color="#FFFFFF" strokeWidth={c ? 4 : 5} />
          </View>
          <Text style={[styles.title, c && styles.titleC]}>{S.gate.title}</Text>
          <Text style={[styles.body, c && styles.bodyC]}>{prompt}</Text>
          <View style={[styles.sum, c && styles.sumC]} accessible accessibilityLabel={S.gate.question(question.a, question.op, question.b)}>
            <Text style={[styles.sumText, c && styles.sumTextC]}>
              {question.a} {question.op} {question.b} =
            </Text>
            <View style={styles.slots}>
              {Array.from({ length: slots }, (_, i) => (
                <View key={i} style={[styles.slot, c && styles.slotC, i === typed.length && styles.slotNext]}>
                  <Text style={[styles.slotText, c && styles.slotTextC]}>{typed[i] ?? ''}</Text>
                </View>
              ))}
            </View>
          </View>
          <Text style={[styles.wrong, c && styles.wrongC, !wrong && styles.hidden]} accessibilityLiveRegion="polite">
            {S.gate.wrong}
          </Text>
        </View>

        <View style={[styles.pad, c && styles.padC]}>
          {ROWS.map((row, r) => (
            <View key={r} style={[styles.padRow, c && styles.padRowC]}>
              {/* The last row: an empty space, 0, then delete, as on a phone keypad. */}
              {r === ROWS.length - 1 && <View style={c ? styles.keyC : styles.key} />}
              {row.map((d) => (
                <ToyButton
                  key={d}
                  accessibilityLabel={String(d)}
                  onPress={() => press(d)}
                  colors={KEY_COLORS}
                  borderRadius={c ? 14 : 20}
                  style={c ? styles.keyC : styles.key}
                >
                  <Text style={[styles.keyText, c && styles.keyTextC]}>{d}</Text>
                </ToyButton>
              ))}
              {r === ROWS.length - 1 && (
                <ToyButton
                  accessibilityLabel={S.gate.delete}
                  onPress={erase}
                  colors={KEY_COLORS}
                  borderRadius={c ? 14 : 20}
                  style={c ? styles.keyC : styles.key}
                >
                  <Icon name="backspace" size={c ? 30 : 42} color={colors.ink} strokeWidth={c ? 4.5 : 6} />
                </ToyButton>
              )}
            </View>
          ))}
        </View>

        <IconButton icon="close" accessibilityLabel={S.gate.cancel} onPress={onCancel} diameter={size.touchMin} compactDiameter={RAIL_BUTTON} style={c ? styles.closeC : styles.close} />
      </Animated.View>
    </View>
  );
}

const KEY = 72;
const GAP = 12;
/** Keys and their gap on a phone. */
const KEY_C = 52;
const KEY_GAP_C = 8;

const styles = StyleSheet.create({
  backdrop: {
    ...StyleSheet.absoluteFill,
    backgroundColor: 'rgba(42,39,51,0.5)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 40,
    paddingVertical: 36,
    paddingHorizontal: 44,
    borderRadius: 36,
    backgroundColor: colors.bgApp,
    borderWidth: 4,
    borderBottomWidth: 12,
    borderColor: colors.sand,
  },
  left: { width: 300, alignItems: 'center', gap: 10 },
  lockBadge: {
    width: 76,
    height: 76,
    borderRadius: 38,
    backgroundColor: '#8A5CE6',
    borderBottomWidth: 6,
    borderBottomColor: '#6640B8',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  title: { fontFamily: roundedFont, fontSize: 30, fontWeight: '900', color: colors.ink },
  body: { fontSize: 17, color: colors.inkSoft, textAlign: 'center' },
  sum: { flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: 10 },
  sumText: { fontFamily: roundedFont, fontSize: 44, fontWeight: '800', color: colors.ink },
  slots: { flexDirection: 'row', gap: 8 },
  slot: {
    width: 52,
    height: 64,
    borderRadius: 14,
    backgroundColor: colors.bgCard,
    borderWidth: 3,
    borderColor: colors.sand,
    alignItems: 'center',
    justifyContent: 'center',
  },
  slotNext: { borderColor: '#8A5CE6' },
  slotText: { fontFamily: roundedFont, fontSize: 38, fontWeight: '800', color: colors.ink },
  wrong: { fontSize: 16, fontWeight: '600', color: '#C4572E', marginTop: 4 },
  hidden: { opacity: 0 },
  pad: { gap: GAP, alignItems: 'center' },
  padRow: { flexDirection: 'row', gap: GAP },
  key: { width: KEY, height: KEY },
  keyText: { fontFamily: roundedFont, fontSize: 32, fontWeight: '800', color: colors.ink },
  close: { position: 'absolute', top: -24, right: -24 },
  // Phone (compact): about 280 points tall, so it fits a 375-point screen with room for the close button.
  cardC: { gap: 22, paddingVertical: 14, paddingHorizontal: 22, borderRadius: 26, borderWidth: 3, borderBottomWidth: 8 },
  leftC: { width: 230, gap: 4 },
  lockBadgeC: { width: 48, height: 48, borderRadius: 24, borderBottomWidth: 4, marginBottom: 2 },
  titleC: { fontSize: 20 },
  bodyC: { fontSize: 13 },
  sumC: { gap: 8, marginTop: 6 },
  sumTextC: { fontSize: 30 },
  slotC: { width: 38, height: 46, borderRadius: 10 },
  slotTextC: { fontSize: 26 },
  wrongC: { fontSize: 13, marginTop: 2 },
  padC: { gap: KEY_GAP_C },
  padRowC: { gap: KEY_GAP_C },
  keyC: { width: KEY_C, height: KEY_C },
  keyTextC: { fontSize: 24 },
  closeC: { position: 'absolute', top: -14, right: -14 },
});
