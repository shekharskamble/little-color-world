import * as Haptics from 'expo-haptics';
import { router } from 'expo-router';
import { useCallback, useState } from 'react';
import { StyleSheet, View, type LayoutChangeEvent } from 'react-native';
import { useReducedMotion } from 'react-native-reanimated';

import { S } from '@/i18n';
import { dropTarget, shadowRound, type Box } from '@/engine/games/games';
import type { Point } from '@/engine/geometry/path';
import { CelebrationLayer, type Celebration } from '@/features/coloring/Celebration';
import { popStars } from '@/features/coloring/celebrationStars';
import { ConfettiLayer } from '@/features/coloring/Confetti';
import { PictureMotionView, themeMotion } from '@/features/coloring/PictureMotion';
import { Draggable } from '@/features/games/Draggable';
import { colouredPicture, shadowPool } from '@/features/games/pictures';
import { PictureView, ShadowView } from '@/features/games/PictureViews';
import { noteFinished } from '@/features/settings/grownUps';
import { finishFeedback } from '@/ui/feedback';
import { IconButton } from '@/ui/IconButton';
import { RAIL_BUTTON, useCompact } from '@/ui/compact';
import { RainbowTitle } from '@/ui/RainbowTitle';
import { SideRail } from '@/ui/SideRail';
import { Screen } from '@/ui/Screen';
import { SizePicker } from '@/ui/SizePicker';
import { colors, radius, size } from '@/ui/tokens';
import { useActivityMusic } from '@/features/music/useMenuMusic';
import { dealRand } from '@/features/games/storeCapture';

/** Pictures per round (owner 2026-12-05: more choices, as in Picture Puzzle); 3, few and big, for the youngest. */
const SIZES = [3, 4, 5] as const;
type Count = (typeof SIZES)[number];
const GAP = 40;
/** On a phone in landscape (docs/IPHONE.md): the gap between cards. */
const GAP_COMPACT = 14;
const POP_MS = 1000;

// Most iPads have no haptic engine; the calls are harmless there.
const haptic = {
  light: () => void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {}),
  // The ta-da and success haptic, the same in every mode (src/ui/feedback.ts).
  success: finishFeedback,
};

let nextKey = 1;

/**
 * Shadow Match (docs/UX.md): three to five shadows in a row (three to start), the same pictures in colour below in another order. Drag
 * each picture onto its shadow: it glides in with stars; a wrong drop slides back, with no fuss. When all are
 * home, confetti plays and the arrow deals a new round. Rounds are random and nothing is saved.
 */
export function ShadowScreen() {
  useActivityMusic();
  const compact = useCompact();
  const gap = compact ? GAP_COMPACT : GAP;
  const [count, setCount] = useState<Count>(3);
  const [round, setRound] = useState(() => shadowRound(shadowPool(), 3, dealRand()));
  // Part of each card's key, so a new round never reuses a card that sat somewhere else.
  const [deal, setDeal] = useState(0);
  const [placed, setPlaced] = useState<ReadonlySet<string>>(new Set());
  const [area, setArea] = useState({ w: 0, h: 0 });
  const still = useReducedMotion();
  const [pops, setPops] = useState<Celebration[]>([]);
  const [confetti, setConfetti] = useState<number | null>(null);
  const donePop = useCallback((key: number) => setPops((p) => p.filter((c) => c.key !== key)), []);
  const doneConfetti = useCallback(() => setConfetti(null), []);
  const done = placed.size === round.shadows.length;

  const onLayout = (e: LayoutChangeEvent) => setArea({ w: e.nativeEvent.layout.width, h: e.nativeEvent.layout.height });
  // Square cells in two rows: shadows on top, cards below, centred.
  const cell = Math.max(0, Math.min((area.w - gap * (count + 1)) / count, (area.h - gap * 3) / 2));
  const left = (area.w - (cell * count + gap * (count - 1))) / 2;
  const top = (area.h - (cell * 2 + gap)) / 2;
  const slots: Box[] = round.shadows.map((_, i) => ({ x: left + i * (cell + gap), y: top, width: cell, height: cell }));
  const homes = round.cards.map((_, i) => ({ x: left + i * (cell + gap), y: top + cell + gap }));

  const drop = (picture: string, centre: Point): Point | null => {
    const slot = dropTarget(slots, centre, cell * 0.2);
    if (slot < 0 || round.shadows[slot] !== picture) {
      haptic.light();
      return null;
    }
    const next = new Set(placed).add(picture);
    setPlaced(next);
    setPops((p) => [...p, { key: nextKey++, stars: popStars(centre.x, centre.y, still), duration: POP_MS }]);
    if (next.size === round.shadows.length) {
      haptic.success();
      noteFinished();
      if (!still) setConfetti(nextKey++);
    } else {
      haptic.light();
    }
    return { x: slots[slot]!.x, y: slots[slot]!.y };
  };

  const newRound = (n: Count = count) => {
    setCount(n);
    setRound(shadowRound(shadowPool(), n, dealRand()));
    setPlaced(new Set());
    setDeal((d) => d + 1);
  };

  const backButton = (
    <IconButton icon="back" tone="blue" accessibilityLabel={S.say.back} diameter={size.touchPrimary} compactDiameter={RAIL_BUTTON} onPress={() => router.dismissTo('/')} />
  );
  const nextButton = (
    <IconButton icon="next" tone="green" diameter={size.touchPrimary} compactDiameter={RAIL_BUTTON} accessibilityLabel={S.say.newPictures} onPress={() => newRound()} />
  );
  const sizePicker = <SizePicker sizes={SIZES} value={count} onPick={newRound} label={S.say.pictures} vertical={compact} />;

  const card = (
      <View style={[styles.card, compact && styles.cardCompact]} onLayout={onLayout}>
        {cell > 0 && (
          <>
            {round.shadows.map((id, i) => {
              const picture = colouredPicture(id);
              return (
                <View key={`s-${deal}-${id}`} style={[styles.slot, compact && styles.slotCompact, { left: slots[i]!.x, top: slots[i]!.y, width: cell, height: cell }]}>
                  {picture && <ShadowView picture={picture} style={styles.fill} />}
                </View>
              );
            })}
            {round.cards.map((id, i) => {
              const picture = colouredPicture(id);
              return (
                <Draggable
                  key={`c-${deal}-${id}`}
                  x={homes[i]!.x}
                  y={homes[i]!.y}
                  width={cell}
                  height={cell}
                  locked={placed.has(id)}
                  onDrop={(centre) => drop(id, centre)}
                >
                  <View style={[styles.picture, compact && styles.pictureCompact, placed.has(id) && styles.pictureHome]}>
                    {/* All home: each picture makes its theme's little move in turn, a small wave (docs/UX.md "Picture moves"). */}
                    {picture && (
                      <PictureMotionView motion={themeMotion(picture.page.themeId)} playKey={confetti} delayMs={i * 150} style={styles.fill}>
                        <PictureView picture={picture} style={styles.fill} />
                      </PictureMotionView>
                    )}
                  </View>
                </Draggable>
              );
            })}
          </>
        )}
        <CelebrationLayer items={pops} onDone={donePop} />
        {done && (
          <View style={[styles.finish, compact && styles.finishCompact]}>
            <IconButton icon="next" tone="green" accessibilityLabel={S.say.moreShadows} diameter={120} compactDiameter={RAIL_BUTTON} onPress={() => newRound()} />
          </View>
        )}
      </View>
  );

  // A phone in landscape (docs/IPHONE.md, "two rows, full height"): back, next and the 3/4/5 choice down the left, so the
  // cards get the whole height; no title on phone (owner 2026-12-24).
  if (compact) {
    return (
      <Screen scenery="sky" bottomPadding={8} overlay={<ConfettiLayer playKey={confetti} onDone={doneConfetti} />}>
        <View style={styles.compactBody}>
          <SideRail>
            {backButton}
            {nextButton}
            {sizePicker}
          </SideRail>
          {card}
        </View>
      </Screen>
    );
  }

  return (
    <Screen scenery="sky" bottomPadding={8} overlay={<ConfettiLayer playKey={confetti} onDone={doneConfetti} />}>
      <View style={styles.topBar}>
        {backButton}
        {sizePicker}
        <RainbowTitle title={S.home.shadow} subtitle={S.play.shadow} />
        {nextButton}
      </View>
      {card}
    </Screen>
  );
}

const styles = StyleSheet.create({
  topBar: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16, gap: 16 },
  card: { flex: 1, backgroundColor: colors.bgCard, borderRadius: radius.card, overflow: 'hidden', borderWidth: 6, borderColor: colors.sand },
  slot: { position: 'absolute', borderRadius: 28, borderWidth: 4, borderStyle: 'dashed', borderColor: '#D9CFE6', padding: 14 },
  picture: { flex: 1, borderRadius: 28, borderWidth: 4, borderColor: '#F3E4BF', backgroundColor: colors.bgCard, padding: 14 },
  pictureHome: { borderColor: '#9EDDC4' },
  fill: { flex: 1 },
  finish: { position: 'absolute', right: 32, bottom: 32 },
  // Phone (compact) layout, docs/IPHONE.md.
  compactBody: { flex: 1, flexDirection: 'row', gap: 8 },
  cardCompact: { borderRadius: 22, borderWidth: 4 },
  slotCompact: { borderRadius: 18, borderWidth: 3, padding: 8 },
  pictureCompact: { borderRadius: 18, borderWidth: 3, padding: 8 },
  finishCompact: { right: 12, bottom: 12 },
});
