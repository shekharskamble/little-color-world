import * as Haptics from 'expo-haptics';
import { router } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { StyleSheet, View, type LayoutChangeEvent } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withDelay, withTiming } from 'react-native-reanimated';

import { S, pageTitle } from '@/i18n';
import { pieceCell, puzzleBoardWidth, PUZZLE_SIZES, shuffle, snapsHome, type Box, type PuzzleSize } from '@/engine/games/games';
import { jigsawEdges, KNOB } from '@/engine/games/jigsaw';
import type { Point } from '@/engine/geometry/path';
import { CelebrationLayer, type Celebration } from '@/features/coloring/Celebration';
import { popStars } from '@/features/coloring/celebrationStars';
import { ConfettiLayer } from '@/features/coloring/Confetti';
import { PictureMotionView, themeMotion } from '@/features/coloring/PictureMotion';
import { Draggable } from '@/features/games/Draggable';
import { dealRand } from '@/features/games/storeCapture';
import type { ColouredPicture } from '@/features/games/pictures';
import { PictureView } from '@/features/games/PictureViews';
import { savePuzzleDone } from '@/persistence/activityRepository';
import { JigsawGuide, JigsawPiece, useBoardArt } from './JigsawPiece';
import { noteFinished } from '@/features/settings/grownUps';
import { finishFeedback } from '@/ui/feedback';
import { IconButton } from '@/ui/IconButton';
import { RainbowTitle } from '@/ui/RainbowTitle';
import { Screen } from '@/ui/Screen';
import { SizePicker } from '@/ui/SizePicker';
import { colors, radius, size } from '@/ui/tokens';
import { useActivityMusic } from '@/features/music/useMenuMusic';
import { RAIL_BUTTON, useCompact } from '@/ui/compact';
import { SideRail } from '@/ui/SideRail';

const SIZES: PuzzleSize[] = [4, 6, 9];
const PAD = 24;
/** Space between the waiting pieces, points. */
const TRAY_GAP = 12;
/** The board's share of the width; the pieces wait to its right, side by side rather than piled up. */
const BOARD_SHARE = 0.52;
/** Page aspect (the pictures are 4:3). */
const ASPECT = 4 / 3;
const POP_MS = 1000;

// Most iPads have no haptic engine; the calls are harmless there.
const haptic = {
  light: () => void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {}),
  // The ta-da and success haptic, the same in every mode (src/ui/feedback.ts).
  success: finishFeedback,
};

let nextKey = 1;

/**
 * Picture Puzzle (docs/UX.md): the picture cut into 4, 6 or 9 big pieces. The board shows a faint ghost of the picture;
 * the pieces wait, jumbled, beside it. A piece dropped near its place snaps in with stars and stays; anywhere else it
 * stays where it was put. All in place: confetti, and a check back to the pictures. A finished puzzle is saved, so the
 * list can show its check.
 */
export function PuzzleScreen({
  item,
  picture,
  demoPlaced = null,
}: {
  item: { id: string; version: number };
  picture: ColouredPicture;
  /** Screenshots only (src/features/games/demo.ts): a 4-piece puzzle with this many pieces already in place. */
  demoPlaced?: number | null;
}) {
  useActivityMusic();
  // A phone in landscape (docs/IPHONE.md): the buttons in a column on the left, no title bar.
  const compact = useCompact();
  const db = useSQLiteContext();
  const [pieces, setPieces] = useState<PuzzleSize>(4);
  const [deal, setDeal] = useState(0);
  // Which way each knob points; a new set for every new deal (src/engine/games/jigsaw.ts).
  const [edges, setEdges] = useState(() => jigsawEdges(PUZZLE_SIZES[4].rows, PUZZLE_SIZES[4].cols, dealRand()));
  const [area, setArea] = useState({ w: 0, h: 0 });
  const [placed, setPlaced] = useState<ReadonlySet<number>>(() => new Set(Array.from({ length: Math.min(demoPlaced ?? 0, 3) }, (_, i) => i)));
  const [rest, setRest] = useState<ReadonlyMap<number, Point>>(new Map());
  const still = useReducedMotion();
  const [pops, setPops] = useState<Celebration[]>([]);
  const [confetti, setConfetti] = useState<number | null>(null);
  const donePop = useCallback((key: number) => setPops((p) => p.filter((c) => c.key !== key)), []);
  const doneConfetti = useCallback(() => setConfetti(null), []);
  const done = placed.size === pieces;
  // Once the finished picture covers the board, the board and pieces go (the picture grows past the board's edges).
  const [covered, setCovered] = useState(false);
  useEffect(() => {
    if (!done) return;
    const t = setTimeout(() => setCovered(true), GROW_DELAY_MS + 300);
    return () => clearTimeout(t);
  }, [done]);

  const onLayout = (e: LayoutChangeEvent) => setArea({ w: e.nativeEvent.layout.width, h: e.nativeEvent.layout.height });
  // At most half the space, so the pieces beside it always have room for a block at least two pieces wide (on the
  // iPad mini a wider board left them one overlapping column).
  // Shrinks a little when needed so the waiting jigsaw pieces never overlap (puzzleBoardWidth).
  const boardW = puzzleBoardWidth(area.w, area.h, pieces, { pad: PAD, trayGap: TRAY_GAP, share: BOARD_SHARE, aspect: ASPECT, knob: KNOB });
  const board: Box = { x: PAD, y: (area.h - boardW / ASPECT) / 2, width: boardW, height: boardW / ASPECT };
  const { rows, cols } = PUZZLE_SIZES[pieces];
  const pw = boardW / cols;
  const ph = board.height / rows;
  // Knobs reach this far past a piece's cell, so waiting pieces keep that much more room between them.
  const knob = KNOB * Math.min(pw, ph);
  const art = useBoardArt(picture, board.width, board.height);

  // Where each piece starts: a tidy block right of the board, small even gaps, centred in the space (owner
  // 2026-11-29: spreading rows to the top and bottom left a gap). Pieces overlap only if there isn't room.
  const starts = useMemo(() => {
    const trayGap = TRAY_GAP + knob;
    const trayX = board.x + board.width + PAD + knob;
    const trayW = Math.max(pw, area.w - trayX - PAD);
    const trayH = area.h - PAD * 2;
    const across = Math.max(1, Math.min(pieces, Math.floor((trayW + trayGap) / (pw + trayGap))));
    const down = Math.ceil(pieces / across);
    // Step between pieces: their size plus a gap, squeezed (overlapping) when the block would not fit.
    const stepX = across > 1 ? Math.min(pw + trayGap, (trayW - pw) / (across - 1)) : 0;
    const stepY = down > 1 ? Math.min(ph + trayGap, (trayH - ph) / (down - 1)) : 0;
    const left = trayX + (trayW - (pw + stepX * (across - 1))) / 2;
    const top = PAD + (trayH - (ph + stepY * (down - 1))) / 2;
    const spots = Array.from({ length: pieces }, (_, k) => ({ x: left + (k % across) * stepX, y: top + Math.floor(k / across) * stepY }));
    // A new `deal` (mix up) jumbles them again.
    return deal >= 0 ? shuffle(spots, dealRand()) : spots;
  }, [pieces, deal, area.w, area.h, board.x, board.width, pw, ph, knob]);

  const drop = (i: number, centre: Point): Point | null => {
    const cell = pieceCell(board, pieces, i);
    if (!snapsHome(cell, centre)) {
      // Stays where it was put, kept on the card.
      const at = {
        x: Math.max(0, Math.min(area.w - pw, centre.x - pw / 2)),
        y: Math.max(0, Math.min(area.h - ph, centre.y - ph / 2)),
      };
      setRest((r) => new Map(r).set(i, at));
      return at;
    }
    const next = new Set(placed).add(i);
    setPlaced(next);
    setPops((p) => [...p, { key: nextKey++, stars: popStars(centre.x, centre.y, still), duration: POP_MS }]);
    if (next.size === pieces) {
      haptic.success();
      noteFinished();
      if (!still) setConfetti(nextKey++);
      savePuzzleDone(db, item.id, item.version, pieces).catch((e: unknown) => console.warn('Could not save puzzle', e));
    } else {
      haptic.light();
    }
    return { x: cell.x, y: cell.y };
  };

  const restart = (next: PuzzleSize = pieces) => {
    setPieces(next);
    setEdges(jigsawEdges(PUZZLE_SIZES[next].rows, PUZZLE_SIZES[next].cols, dealRand()));
    setPlaced(new Set());
    setCovered(false);
    setRest(new Map());
    setDeal((d) => d + 1);
  };

  return (
    <Screen scenery="sky" bottomPadding={8} overlay={<ConfettiLayer playKey={confetti} onDone={doneConfetti} />}>
      <View style={compact ? styles.compactBody : styles.column}>
      {compact ? (
        <SideRail>
          <IconButton icon="back" tone="blue" accessibilityLabel={S.say.back} compactDiameter={RAIL_BUTTON} onPress={() => router.dismissTo('/puzzle')} />
          <IconButton icon="reset" tone="teal" compactDiameter={RAIL_BUTTON} accessibilityLabel={S.say.mixPieces} onPress={() => restart()} />
          <SizePicker sizes={SIZES} value={pieces} onPick={(n) => restart(n)} label={S.say.pieces} vertical />
        </SideRail>
      ) : (
      <View style={styles.topBar}>
        <IconButton icon="back" tone="blue" accessibilityLabel={S.say.back} diameter={size.touchPrimary} onPress={() => router.dismissTo('/puzzle')} />
        <SizePicker sizes={SIZES} value={pieces} onPick={(n) => restart(n)} label={S.say.pieces} />
        <RainbowTitle title={pageTitle(picture.page)} subtitle={S.play.puzzle} />
        <IconButton icon="reset" tone="teal" diameter={size.touchPrimary} accessibilityLabel={S.say.mixPieces} onPress={() => restart()} />
      </View>
      )}
      <View style={[styles.card, compact && styles.cardCompact]} onLayout={onLayout}>
        {boardW > 0 && !covered && (
          <>
            <View style={[styles.board, { left: board.x, top: board.y, width: board.width, height: board.height }]}>
              {/* A faint ghost of the picture, so the child can see where things go. */}
              <View style={[StyleSheet.absoluteFill, styles.ghost]}>
                <PictureView picture={picture} full style={styles.fill} />
              </View>
              <JigsawGuide edges={edges} rows={rows} cols={cols} width={board.width} height={board.height} />
            </View>
            {Array.from({ length: pieces }, (_, i) => {
              const at = rest.get(i) ?? starts[i]!;
              const cell = pieceCell(board, pieces, i);
              const home = placed.has(i);
              return (
                <Draggable
                  key={`${deal}-${i}`}
                  x={home ? cell.x : at.x}
                  y={home ? cell.y : at.y}
                  width={pw}
                  height={ph}
                  locked={home}
                  onDrop={(centre) => drop(i, centre)}
                >
                  <JigsawPiece picture={picture} art={art} edges={edges} rows={rows} cols={cols} index={i} width={pw} height={ph} loose={!home} />
                </Draggable>
              );
            })}
          </>
        )}
        {done && boardW > 0 && <FinishedPicture picture={picture} board={board} area={area} still={still} reserve={(compact ? RAIL_BUTTON : CHECK_D) + FINISH_EDGE * 2} />}
        <CelebrationLayer items={pops} onDone={donePop} />
        {done && (
          <View style={styles.finish}>
            <IconButton icon="check" tone="green" accessibilityLabel={S.say.allDone} diameter={CHECK_D} compactDiameter={RAIL_BUTTON} onPress={() => router.dismissTo('/puzzle')} />
          </View>
        )}
      </View>
      </View>
    </Screen>
  );
}

/** A moment for the last piece to snap in and its stars to start before the picture grows. */
const GROW_DELAY_MS = 450;
/** The finish ✓: its size and its distance from the card's edges. */
const CHECK_D = 120;
const FINISH_EDGE = 32;
const GROW_MS = 750;

/**
 * The finished puzzle as one whole picture (owner 2026-12-29: finished on one side of the card "doesn't look that
 * good"): it starts exactly over the board, so the seams just fade, then grows to fill the card, centred. With Reduce
 * Motion it simply fades in at full size.
 */
function FinishedPicture({
  picture,
  board,
  area,
  still,
  reserve,
}: {
  picture: ColouredPicture;
  board: Box;
  area: { w: number; h: number };
  still: boolean;
  /** Room kept free on the right for the ✓ (owner 2026-12-29: it overlapped the picture). */
  reserve: number;
}) {
  const room = area.w - reserve;
  const fw = Math.min(room - PAD * 2, (area.h - PAD * 2) * ASPECT);
  const fh = fw / ASPECT;
  const fx = (room - fw) / 2;
  const fy = (area.h - fh) / 2;
  // From the board's place and size to the full one.
  const s0 = board.width / fw;
  const dx = board.x + board.width / 2 - (fx + fw / 2);
  const dy = board.y + board.height / 2 - (fy + fh / 2);
  const fade = useSharedValue(0);
  const grow = useSharedValue(still ? 1 : 0);
  useEffect(() => {
    fade.set(withDelay(still ? 0 : GROW_DELAY_MS, withTiming(1, { duration: still ? 400 : 250 })));
    if (!still) grow.set(withDelay(GROW_DELAY_MS + 150, withTiming(1, { duration: GROW_MS, easing: Easing.inOut(Easing.cubic) })));
  }, [fade, grow, still]);
  const style = useAnimatedStyle(() => {
    const p = grow.get();
    return {
      opacity: fade.get(),
      transform: [{ translateX: dx * (1 - p) }, { translateY: dy * (1 - p) }, { scale: s0 + (1 - s0) * p }],
    };
  });
  return (
    // box-none: the picture takes no touches, but its "move again" button does.
    <Animated.View pointerEvents="box-none" style={[styles.board, styles.finished, { left: fx, top: fy, width: fw, height: fh }, style]}>
      {/* Once it has grown to full size, the picture makes its theme's little move (docs/UX.md "Picture moves"). */}
      <PictureMotionView replayable motion={themeMotion(picture.page.themeId)} playKey={still ? null : 1} delayMs={GROW_DELAY_MS + 150 + GROW_MS} style={styles.fill}>
        <PictureView picture={picture} full style={styles.fill} />
      </PictureMotionView>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  column: { flex: 1 },
  // Phone (compact) layout, docs/IPHONE.md.
  compactBody: { flex: 1, flexDirection: 'row', gap: 8 },
  cardCompact: { borderRadius: 22, borderWidth: 4 },
  topBar: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16, gap: 16 },
  card: { flex: 1, backgroundColor: colors.bgCard, borderRadius: radius.card, overflow: 'hidden', borderWidth: 6, borderColor: colors.sand },
  board: { position: 'absolute', borderRadius: 12, borderWidth: 3, borderColor: '#E5DCC8', overflow: 'hidden' },
  ghost: { opacity: 0.18 },
  // Above the pieces (a dragged piece lifts itself up, src/features/games/Draggable.tsx), below the ✓.
  finished: { backgroundColor: colors.bgCard, zIndex: 50 },
  fill: { flex: 1 },
  finish: { position: 'absolute', right: FINISH_EDGE, bottom: FINISH_EDGE, zIndex: 60 },
});
