import * as Haptics from 'expo-haptics';
import { router } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { StyleSheet, View, type LayoutChangeEvent } from 'react-native';
import { useReducedMotion } from 'react-native-reanimated';

import { dealMemory, flipMemory, isMemoryDone, settleMemory } from '@/engine/games/games';
import { CelebrationLayer, type Celebration } from '@/features/coloring/Celebration';
import { popStars } from '@/features/coloring/celebrationStars';
import { ConfettiLayer } from '@/features/coloring/Confetti';
import { colouredPicture, picturePool } from '@/features/games/pictures';
import { PictureView } from '@/features/games/PictureViews';
import { IconButton } from '@/ui/IconButton';
import { RainbowTitle } from '@/ui/RainbowTitle';
import { Screen } from '@/ui/Screen';
import { colors, radius, size } from '@/ui/tokens';

import { FlipCard } from './FlipCard';

const PAIRS = 4;
const COLS = 4;
const GAP = 24;
/** How long a wrong pair stays face up, so the child can see both. */
const LOOK_MS = 1100;
const POP_MS = 1000;
const BACK = '#7FCFDB';

// Most iPads have no haptic engine; the calls are harmless there.
const haptic = {
  light: () => void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {}),
  success: () => void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {}),
};

let nextKey = 1;

/**
 * Memory Pairs (docs/UX.md): eight cards face down; turn two at a time to find the matching pictures. A pair stays
 * face up with stars; a wrong pair turns back after a moment. No moves are counted. When all are found, confetti plays
 * and the arrow deals again. Nothing is saved.
 */
export function PairsScreen({ demoFound = null }: { demoFound?: number | null }) {
  const [state, setState] = useState(() => {
    const dealt = dealMemory(picturePool(), PAIRS);
    if (!demoFound) return dealt;
    // Screenshots only (src/features/games/demo.ts): the first few pairs already found.
    const found = new Set(
      dealt.cards
        .map((c) => c.picture)
        .filter((p, i, all) => all.indexOf(p) === i)
        .slice(0, Math.min(demoFound, PAIRS - 1)),
    );
    return { ...dealt, cards: dealt.cards.map((c) => (found.has(c.picture) ? { ...c, matched: true } : c)) };
  });
  const [area, setArea] = useState({ w: 0, h: 0 });
  const still = useReducedMotion();
  const [pops, setPops] = useState<Celebration[]>([]);
  const [confetti, setConfetti] = useState<number | null>(null);
  const donePop = useCallback((key: number) => setPops((p) => p.filter((c) => c.key !== key)), []);
  const doneConfetti = useCallback(() => setConfetti(null), []);
  const done = isMemoryDone(state);

  // A wrong pair turns back over after a look.
  useEffect(() => {
    if (state.open.length !== 2) return;
    const t = setTimeout(() => setState(settleMemory), LOOK_MS);
    return () => clearTimeout(t);
  }, [state.open]);

  const onLayout = (e: LayoutChangeEvent) => setArea({ w: e.nativeEvent.layout.width, h: e.nativeEvent.layout.height });
  const rows = Math.ceil(state.cards.length / COLS);
  const cardW = Math.max(0, Math.min((area.w - GAP * (COLS + 1)) / COLS, ((area.h - GAP * (rows + 1)) / rows) * 0.85));
  const cardH = cardW / 0.85;
  const left = (area.w - (cardW * COLS + GAP * (COLS - 1))) / 2;
  const top = (area.h - (cardH * rows + GAP * (rows - 1))) / 2;

  const flip = (i: number) => {
    const next = flipMemory(state, i);
    if (next === state) return;
    setState(next);
    const found = next.cards[i]!.matched && !state.cards[i]!.matched;
    if (!found) {
      haptic.light();
      return;
    }
    const x = left + (i % COLS) * (cardW + GAP) + cardW / 2;
    const y = top + Math.floor(i / COLS) * (cardH + GAP) + cardH / 2;
    setPops((p) => [...p, { key: nextKey++, stars: popStars(x, y, still), duration: POP_MS }]);
    if (isMemoryDone(next)) {
      haptic.success();
      if (!still) setConfetti(nextKey++);
    } else {
      haptic.light();
    }
  };

  const deal = () => setState(dealMemory(picturePool(), PAIRS));

  return (
    <Screen scenery="sky" bottomPadding={8} overlay={<ConfettiLayer playKey={confetti} onDone={doneConfetti} />}>
      <View style={styles.topBar}>
        <IconButton icon="back" tone="blue" accessibilityLabel="Back" diameter={size.touchPrimary} onPress={() => router.dismissTo('/')} />
        <RainbowTitle title="Memory Pairs" subtitle="Find the two that match" />
        <IconButton icon="reset" tone="teal" diameter={size.touchPrimary} accessibilityLabel="New cards" onPress={deal} />
      </View>
      <View style={styles.card} onLayout={onLayout}>
        {cardW > 0 &&
          state.cards.map((c, i) => {
            const picture = colouredPicture(c.picture);
            return (
              <FlipCard
                key={i}
                faceUp={c.matched || state.open.includes(i)}
                back={BACK}
                starSize={cardW * 0.42}
                accessibilityLabel={`Card ${i + 1}`}
                onPress={() => flip(i)}
                style={{
                  position: 'absolute',
                  left: left + (i % COLS) * (cardW + GAP),
                  top: top + Math.floor(i / COLS) * (cardH + GAP),
                  width: cardW,
                  height: cardH,
                }}
              >
                {picture && <PictureView picture={picture} full style={styles.fill} />}
              </FlipCard>
            );
          })}
        <CelebrationLayer items={pops} onDone={donePop} />
        {done && (
          <View style={styles.finish}>
            <IconButton icon="next" tone="green" accessibilityLabel="Play again" diameter={120} onPress={deal} />
          </View>
        )}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  topBar: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 },
  card: { flex: 1, backgroundColor: colors.bgCard, borderRadius: radius.card, overflow: 'hidden', borderWidth: 6, borderColor: colors.sand },
  fill: { flex: 1 },
  finish: { position: 'absolute', right: 32, bottom: 32 },
});
