import * as Haptics from 'expo-haptics';
import { router } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { StyleSheet, View, type LayoutChangeEvent } from 'react-native';
import { useReducedMotion } from 'react-native-reanimated';

import { S } from '@/i18n';
import { dealMemory, flipMemory, isMemoryDone, memoryGrid, settleMemory } from '@/engine/games/games';
import { CelebrationLayer, type Celebration } from '@/features/coloring/Celebration';
import { popStars } from '@/features/coloring/celebrationStars';
import { ConfettiLayer } from '@/features/coloring/Confetti';
import { PictureMotionView, themeMotion } from '@/features/coloring/PictureMotion';
import { colouredPicture, picturePool } from '@/features/games/pictures';
import { PictureView } from '@/features/games/PictureViews';
import { noteFinished } from '@/features/settings/grownUps';
import { finishFeedback } from '@/ui/feedback';
import { IconButton } from '@/ui/IconButton';
import { RAIL_BUTTON, useCompact } from '@/ui/compact';
import { RainbowTitle } from '@/ui/RainbowTitle';
import { SideRail } from '@/ui/SideRail';
import { Screen } from '@/ui/Screen';
import { SizePicker } from '@/ui/SizePicker';
import { colors, radius, size } from '@/ui/tokens';

import { FlipCard } from './FlipCard';
import { useActivityMusic } from '@/features/music/useMenuMusic';
import { dealRand } from '@/features/games/storeCapture';

/** Cards on the table (owner 2026-12-05: more choices, as in Picture Puzzle); 8 for the youngest. */
const SIZES = [8, 12, 16] as const;
type Cards = (typeof SIZES)[number];
const GAP = 24;
/** On a phone in landscape (docs/IPHONE.md): a smaller gap, so the wide grids (6 × 2, 8 × 2) keep big cards. */
const GAP_COMPACT = 10;
/** Card width / height. */
const CARD_ASPECT = 0.85;
/** How long a wrong pair stays face up, so the child can see both. */
const LOOK_MS = 1100;
const POP_MS = 1000;
const BACK = '#7FCFDB';

// Most iPads have no haptic engine; the calls are harmless there.
const haptic = {
  light: () => void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {}),
  // The ta-da and success haptic, the same in every mode (src/ui/feedback.ts).
  success: finishFeedback,
};

let nextKey = 1;

/**
 * Memory Pairs (docs/UX.md): 8, 12 or 16 cards face down (8 to start); turn two at a time to find the matching pictures. A pair stays
 * face up with stars; a wrong pair turns back after a moment. No moves are counted. When all are found, confetti plays
 * and the arrow deals again. Nothing is saved.
 */
export function PairsScreen({ demoFound = null }: { demoFound?: number | null }) {
  useActivityMusic();
  const compact = useCompact();
  const gap = compact ? GAP_COMPACT : GAP;
  const [cards, setCards] = useState<Cards>(8);
  const [state, setState] = useState(() => {
    const dealt = dealMemory(picturePool(), 4, dealRand());
    if (!demoFound) return dealt;
    // Screenshots only (src/features/games/demo.ts): the first few pairs already found.
    const found = new Set(
      dealt.cards
        .map((c) => c.picture)
        .filter((p, i, all) => all.indexOf(p) === i)
        .slice(0, Math.min(demoFound, 3)),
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
  const { cols: COLS, rows, cardW } = memoryGrid(state.cards.length, area.w, area.h, gap, CARD_ASPECT);
  const cardH = cardW / CARD_ASPECT;
  const left = (area.w - (cardW * COLS + gap * (COLS - 1))) / 2;
  const top = (area.h - (cardH * rows + gap * (rows - 1))) / 2;

  const flip = (i: number) => {
    const next = flipMemory(state, i);
    if (next === state) return;
    setState(next);
    const found = next.cards[i]!.matched && !state.cards[i]!.matched;
    // The card's press already gave the tap (src/ui/Tappable.tsx).
    if (!found) return;
    const x = left + (i % COLS) * (cardW + gap) + cardW / 2;
    const y = top + Math.floor(i / COLS) * (cardH + gap) + cardH / 2;
    setPops((p) => [...p, { key: nextKey++, stars: popStars(x, y, still), duration: POP_MS }]);
    if (isMemoryDone(next)) {
      haptic.success();
      noteFinished();
      if (!still) setConfetti(nextKey++);
    }
  };

  const deal = (n: Cards = cards) => {
    setCards(n);
    setState(dealMemory(picturePool(), n / 2, dealRand()));
  };

  const backButton = (
    <IconButton icon="back" tone="blue" accessibilityLabel={S.say.back} diameter={size.touchPrimary} compactDiameter={RAIL_BUTTON} onPress={() => router.dismissTo('/')} />
  );
  const resetButton = (
    <IconButton icon="reset" tone="teal" diameter={size.touchPrimary} compactDiameter={RAIL_BUTTON} accessibilityLabel={S.say.newCards} onPress={() => deal()} />
  );
  const sizePicker = <SizePicker sizes={SIZES} value={cards} onPick={deal} label={S.say.cards} vertical={compact} />;

  const table = (
      <View style={[styles.card, compact && styles.cardCompact]} onLayout={onLayout}>
        {cardW > 0 &&
          state.cards.map((c, i) => {
            const picture = colouredPicture(c.picture);
            return (
              <FlipCard
                key={i}
                faceUp={c.matched || state.open.includes(i)}
                back={BACK}
                starSize={cardW * 0.42}
                accessibilityLabel={S.say.card(i + 1)}
                onPress={() => flip(i)}
                style={{
                  position: 'absolute',
                  left: left + (i % COLS) * (cardW + gap),
                  top: top + Math.floor(i / COLS) * (cardH + gap),
                  width: cardW,
                  height: cardH,
                }}
              >
                {/* All found: each card's picture makes its theme's little move in turn (docs/UX.md "Picture moves"). */}
                {picture && (
                  <PictureMotionView motion={themeMotion(picture.page.themeId)} playKey={confetti} delayMs={i * 90} style={styles.fill}>
                    <PictureView picture={picture} full style={styles.fill} />
                  </PictureMotionView>
                )}
              </FlipCard>
            );
          })}
        <CelebrationLayer items={pops} onDone={donePop} />
        {done && (
          <View style={[styles.finish, compact && styles.finishCompact]}>
            <IconButton icon="next" tone="green" accessibilityLabel={S.say.playAgain} diameter={120} compactDiameter={RAIL_BUTTON} onPress={() => deal()} />
          </View>
        )}
      </View>
  );

  // A phone in landscape (docs/IPHONE.md, "wide grid"): back, restart and the 8/12/16 choice down the left, the table
  // the whole height; memoryGrid then picks the wide grids (4 × 2, 6 × 2, 8 × 2) that give the biggest cards.
  if (compact) {
    return (
      <Screen scenery="sky" bottomPadding={8} overlay={<ConfettiLayer playKey={confetti} onDone={doneConfetti} />}>
        <View style={styles.compactBody}>
          <SideRail>
            {backButton}
            {resetButton}
            {sizePicker}
          </SideRail>
          {table}
        </View>
      </Screen>
    );
  }

  return (
    <Screen scenery="sky" bottomPadding={8} overlay={<ConfettiLayer playKey={confetti} onDone={doneConfetti} />}>
      <View style={styles.topBar}>
        {backButton}
        {sizePicker}
        <RainbowTitle title={S.home.pairs} subtitle={S.play.pairs} />
        {resetButton}
      </View>
      {table}
    </Screen>
  );
}

const styles = StyleSheet.create({
  topBar: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16, gap: 16 },
  card: { flex: 1, backgroundColor: colors.bgCard, borderRadius: radius.card, overflow: 'hidden', borderWidth: 6, borderColor: colors.sand },
  fill: { flex: 1 },
  finish: { position: 'absolute', right: 32, bottom: 32 },
  // Phone (compact) layout, docs/IPHONE.md.
  compactBody: { flex: 1, flexDirection: 'row', gap: 8 },
  cardCompact: { borderRadius: 22, borderWidth: 4 },
  finishCompact: { right: 12, bottom: 12 },
});
