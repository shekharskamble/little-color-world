import * as Haptics from 'expo-haptics';
import { router } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View, type LayoutChangeEvent } from 'react-native';
import { useReducedMotion } from 'react-native-reanimated';

import { pieceCell, PUZZLE_SIZES, shuffle, snapsHome, type Box, type PuzzleSize } from '@/engine/games/games';
import type { Point } from '@/engine/geometry/path';
import { CelebrationLayer, type Celebration } from '@/features/coloring/Celebration';
import { popStars } from '@/features/coloring/celebrationStars';
import { ConfettiLayer } from '@/features/coloring/Confetti';
import { Draggable } from '@/features/games/Draggable';
import type { ColouredPicture } from '@/features/games/pictures';
import { PictureView } from '@/features/games/PictureViews';
import { savePuzzleDone } from '@/persistence/activityRepository';
import { IconButton } from '@/ui/IconButton';
import { RainbowTitle } from '@/ui/RainbowTitle';
import { Screen } from '@/ui/Screen';
import { colors, radius, roundedFont, size } from '@/ui/tokens';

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
  success: () => void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {}),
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
  const db = useSQLiteContext();
  const [pieces, setPieces] = useState<PuzzleSize>(4);
  const [deal, setDeal] = useState(0);
  const [area, setArea] = useState({ w: 0, h: 0 });
  const [placed, setPlaced] = useState<ReadonlySet<number>>(() => new Set(Array.from({ length: Math.min(demoPlaced ?? 0, 3) }, (_, i) => i)));
  const [rest, setRest] = useState<ReadonlyMap<number, Point>>(new Map());
  const still = useReducedMotion();
  const [pops, setPops] = useState<Celebration[]>([]);
  const [confetti, setConfetti] = useState<number | null>(null);
  const donePop = useCallback((key: number) => setPops((p) => p.filter((c) => c.key !== key)), []);
  const doneConfetti = useCallback(() => setConfetti(null), []);
  const done = placed.size === pieces;

  const onLayout = (e: LayoutChangeEvent) => setArea({ w: e.nativeEvent.layout.width, h: e.nativeEvent.layout.height });
  // At most half the space, so the pieces beside it always have room for a block at least two pieces wide (on the
  // iPad mini a wider board left them one overlapping column).
  const boardW = Math.max(0, Math.min(area.w * BOARD_SHARE - PAD * 2, (area.w - PAD * 3 - TRAY_GAP) / 2, (area.h - PAD * 2) * ASPECT));
  const board: Box = { x: PAD, y: (area.h - boardW / ASPECT) / 2, width: boardW, height: boardW / ASPECT };
  const { rows, cols } = PUZZLE_SIZES[pieces];
  const pw = boardW / cols;
  const ph = board.height / rows;

  // Where each piece starts: a tidy block right of the board, small even gaps, centred in the space (owner
  // 2026-11-29: spreading rows to the top and bottom left a gap). Pieces overlap only if there isn't room.
  const starts = useMemo(() => {
    const trayX = board.x + board.width + PAD;
    const trayW = Math.max(pw, area.w - trayX - PAD);
    const trayH = area.h - PAD * 2;
    const across = Math.max(1, Math.min(pieces, Math.floor((trayW + TRAY_GAP) / (pw + TRAY_GAP))));
    const down = Math.ceil(pieces / across);
    // Step between pieces: their size plus a gap, squeezed (overlapping) when the block would not fit.
    const stepX = across > 1 ? Math.min(pw + TRAY_GAP, (trayW - pw) / (across - 1)) : 0;
    const stepY = down > 1 ? Math.min(ph + TRAY_GAP, (trayH - ph) / (down - 1)) : 0;
    const left = trayX + (trayW - (pw + stepX * (across - 1))) / 2;
    const top = PAD + (trayH - (ph + stepY * (down - 1))) / 2;
    const spots = Array.from({ length: pieces }, (_, k) => ({ x: left + (k % across) * stepX, y: top + Math.floor(k / across) * stepY }));
    // A new `deal` (mix up) jumbles them again.
    return deal >= 0 ? shuffle(spots) : spots;
  }, [pieces, deal, area.w, area.h, board.x, board.width, pw, ph]);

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
      if (!still) setConfetti(nextKey++);
      savePuzzleDone(db, item.id, item.version, pieces).catch((e: unknown) => console.warn('Could not save puzzle', e));
    } else {
      haptic.light();
    }
    return { x: cell.x, y: cell.y };
  };

  const restart = (next: PuzzleSize = pieces) => {
    setPieces(next);
    setPlaced(new Set());
    setRest(new Map());
    setDeal((d) => d + 1);
  };

  return (
    <Screen scenery="sky" bottomPadding={8} overlay={<ConfettiLayer playKey={confetti} onDone={doneConfetti} />}>
      <View style={styles.topBar}>
        <IconButton icon="back" tone="blue" accessibilityLabel="Back" diameter={size.touchPrimary} onPress={() => router.dismissTo('/puzzle')} />
        <View style={styles.sizes}>
          {SIZES.map((n) => (
            <Pressable
              key={n}
              accessibilityRole="button"
              accessibilityLabel={`${n} pieces`}
              accessibilityState={{ selected: n === pieces }}
              onPress={() => restart(n)}
              style={[styles.size, n === pieces && styles.sizeOn]}
            >
              <Text style={[styles.sizeText, n === pieces && styles.sizeTextOn]}>{n}</Text>
            </Pressable>
          ))}
        </View>
        <RainbowTitle title={picture.page.title} subtitle="Put the pieces in place" />
        <IconButton icon="reset" tone="teal" diameter={size.touchPrimary} accessibilityLabel="Mix up the pieces" onPress={() => restart()} />
      </View>
      <View style={styles.card} onLayout={onLayout}>
        {boardW > 0 && (
          <>
            <View style={[styles.board, { left: board.x, top: board.y, width: board.width, height: board.height }]}>
              {/* A faint ghost of the picture, so the child can see where things go. */}
              <View style={[StyleSheet.absoluteFill, styles.ghost]}>
                <PictureView picture={picture} full style={styles.fill} />
              </View>
              {Array.from({ length: pieces }, (_, i) => {
                const c = pieceCell({ x: 0, y: 0, width: board.width, height: board.height }, pieces, i);
                return <View key={i} style={[styles.cell, { left: c.x, top: c.y, width: c.width, height: c.height }]} />;
              })}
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
                  <View style={[styles.piece, !home && styles.pieceLoose]}>
                    <View
                      style={{
                        position: 'absolute',
                        left: -(i % cols) * pw,
                        top: -Math.floor(i / cols) * ph,
                        width: board.width,
                        height: board.height,
                      }}
                    >
                      <PictureView picture={picture} full style={styles.fill} />
                    </View>
                  </View>
                </Draggable>
              );
            })}
          </>
        )}
        <CelebrationLayer items={pops} onDone={donePop} />
        {done && (
          <View style={styles.finish}>
            <IconButton icon="check" tone="green" accessibilityLabel="All done" diameter={120} onPress={() => router.dismissTo('/puzzle')} />
          </View>
        )}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  topBar: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16, gap: 16 },
  sizes: { flexDirection: 'row', gap: 10 },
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
  sizeOn: { backgroundColor: '#F28C6B', borderColor: '#C4572E' },
  sizeText: { fontFamily: roundedFont, fontSize: 28, fontWeight: '900', color: colors.ink },
  sizeTextOn: { color: '#FFFFFF' },
  card: { flex: 1, backgroundColor: colors.bgCard, borderRadius: radius.card, overflow: 'hidden', borderWidth: 6, borderColor: colors.sand },
  board: { position: 'absolute', borderRadius: 12, borderWidth: 3, borderColor: '#E5DCC8', overflow: 'hidden' },
  ghost: { opacity: 0.18 },
  cell: { position: 'absolute', borderWidth: 1, borderColor: '#E5DCC8', borderStyle: 'dashed' },
  piece: { flex: 1, overflow: 'hidden', borderRadius: 6 },
  pieceLoose: {
    borderWidth: 3,
    borderColor: '#FFFFFF',
    shadowColor: '#2A2733',
    shadowOpacity: 0.25,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 3 },
  },
  fill: { flex: 1 },
  finish: { position: 'absolute', right: 32, bottom: 32 },
});
