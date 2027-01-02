import * as Haptics from 'expo-haptics';
import { router, useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withRepeat, withSequence, withSpring, withTiming } from 'react-native-reanimated';

import { S } from '@/i18n';
import { getPage } from '@/content/registry';
import type { FillStyle } from '@/content/schema/fill';
import { DEFAULT_GRID, GRID_SIZES, randomRound, type GridSize, type WordItem, type WordLang } from '@/content/wordSearch';
import { cellsOf, wordAt, type Cell } from '@/engine/wordSearch/puzzle';
import { ConfettiLayer } from '@/features/coloring/Confetti';
import { PictureMotionView, themeMotion } from '@/features/coloring/PictureMotion';
import { useActivityMusic } from '@/features/music/useMenuMusic';
import { PageThumbnail } from '@/render/PageThumbnail';
import { RAIL_BUTTON, useCompact } from '@/ui/compact';
import { noteFinished } from '@/features/settings/grownUps';
import { finishFeedback } from '@/ui/feedback';
import { Icon } from '@/ui/Icon';
import { IconButton } from '@/ui/IconButton';
import { Screen } from '@/ui/Screen';
import { Tappable } from '@/ui/Tappable';
import { colors, roundedFont, size } from '@/ui/tokens';
import { HeaderSpacer } from '@/ui/HeaderSpacer';
import { RainbowTitle } from '@/ui/RainbowTitle';
import { SideRail } from '@/ui/SideRail';
import { SizePicker } from '@/ui/SizePicker';

import { foundFills, roundPaints } from './paints';
import { WordGrid } from './WordGrid';
import { PaintDot } from './PaintDot';
import { STORE_CAPTURE } from '@/features/games/storeCapture';

/** The clue column's width (iPad, phone). */
const LEFT_W = { full: 210, compact: 112 } as const;

/** After this long with nothing found, the first letter of a word still to find glows. */
const HINT_MS = 8000;

/** A new round's seed: always the same in a store-capture build (features/games/storeCapture.ts). */
const newSeed = () => (STORE_CAPTURE ? 20261229 : Math.floor(Math.random() * 2 ** 31));

/**
 * Word Search (docs/ROADMAP.md D16, owner changes 2026-12-28): endless random rounds of picture words from all the
 * pictures, in a 4 × 4 grid (or 5 × 5, 6 × 6). Dragging over a word paints it with the round's next ready-made paint; its
 * picture fills with colour and bounces. All found: confetti and the ta-da; the clue pictures become the "Color it!"
 * choices and More words appears as the green tick top right, so the grid never changes size. The size choice sits in
 * the top bar, as in Memory Pairs and Picture Puzzle. Nothing is ever marked wrong; a pause brings a gentle hint.
 */
export function WordSearchScreen({ lang }: { lang: WordLang }) {
  useActivityMusic();
  const compact = useCompact();
  // Development builds only: `?grid=5` or `?grid=6` opens that size (simulator checks).
  const { grid: gridParam } = useLocalSearchParams<{ grid?: string }>();
  const [gridSize, setGridSize] = useState<GridSize>(() => {
    const n = Number(gridParam);
    return __DEV__ && (GRID_SIZES as readonly number[]).includes(n) ? (n as GridSize) : DEFAULT_GRID;
  });
  const [seed, setSeed] = useState(newSeed);
  /** Words to carry into the next round: the current ones when only the size changes, none for More words. */
  const [keep, setKeep] = useState<readonly WordItem[]>([]);
  // eslint-disable-next-line react-hooks/exhaustive-deps -- `keep` is read once per new seed (set together with it)
  const round = useMemo(() => randomRound(lang, gridSize, seed, keep), [lang, gridSize, seed]);
  const paints = useMemo(() => (round ? roundPaints(seed, round.items.length) : []), [round, seed]);
  /** Found words, by index. */
  const [found, setFound] = useState<ReadonlySet<number>>(new Set());
  const [confetti, setConfetti] = useState<number | null>(null);
  const [hint, setHint] = useState<Cell | null>(null);
  const [lastTouch, setLastTouch] = useState(() => Date.now());
  const puzzle = round?.puzzle ?? null;
  const done = puzzle !== null && found.size === puzzle.placements.length;

  const startRound = (n: GridSize, keepWords: boolean) => {
    setKeep(keepWords && round ? round.items : []);
    setGridSize(n);
    setSeed(newSeed());
    setFound(new Set());
    setHint(null);
  };

  // The hint: after a quiet pause, the first letter of the first word still to find glows until something happens.
  useEffect(() => {
    if (!puzzle || done) return;
    const timer = setTimeout(() => {
      const next = puzzle.placements.findIndex((_, i) => !found.has(i));
      if (next >= 0) setHint(cellsOf(puzzle.placements[next]!)[0]!);
    }, HINT_MS);
    return () => clearTimeout(timer);
  }, [puzzle, found, done, lastTouch]);

  // Development builds only: `?demo=2` finds the first two words, `?demo=all` all of them (simulator checks).
  const { demo } = useLocalSearchParams<{ demo?: string }>();
  useEffect(() => {
    if (!__DEV__ || !demo || !puzzle) return;
    const n = demo === 'all' ? puzzle.placements.length : Number(demo) || 0;
    const timer = setTimeout(() => setFound(new Set(Array.from({ length: n }, (_, i) => i))), 300);
    return () => clearTimeout(timer);
  }, [demo, puzzle]);

  const touch = useCallback(() => {
    setHint(null);
    setLastTouch(Date.now());
  }, []);

  const painted = useMemo(() => {
    const m = new Map<string, FillStyle>();
    if (!puzzle) return m;
    for (const i of found) for (const c of cellsOf(puzzle.placements[i]!)) m.set(`${c.row},${c.col}`, paints[i]!);
    return m;
  }, [puzzle, found, paints]);

  const onDrag = (cells: Cell[]) => {
    if (!puzzle) return;
    const i = wordAt(puzzle, cells);
    if (i < 0 || found.has(i)) return; // a near miss just fades
    const next = new Set(found).add(i);
    setFound(next);
    if (next.size === puzzle.placements.length) {
      setConfetti(Date.now());
      finishFeedback();
      noteFinished();
    } else {
      void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
    }
  };

  if (!round || !puzzle) return null;

  const back = <IconButton icon="back" tone="blue" accessibilityLabel={S.say.back} diameter={size.touchPrimary} compactDiameter={RAIL_BUTTON} onPress={() => router.dismissTo('/')} />;
  // As in Memory Pairs and Picture Puzzle (owner 2026-12-28): the size choice in the top bar, the green tick top right.
  const sizePicker = (
    <SizePicker sizes={GRID_SIZES} value={gridSize} onPick={(n) => n !== gridSize && startRound(n, true)} label={S.words.size} vertical={compact} />
  );
  // More words, once the round is done: the app's green tick for "done, go on". Until then an empty slot keeps the bar
  // from shifting.
  const nextButton = done ? (
    <IconButton icon="check" tone="green" accessibilityLabel={S.words.more} diameter={size.touchPrimary} compactDiameter={RAIL_BUTTON} onPress={() => startRound(gridSize, false)} />
  ) : (
    <HeaderSpacer />
  );
  const clues = (
    <View style={[styles.clues, compact && styles.cluesCompact]}>
      {/* A label that is always there, so the cards never move (owner 2026-12-28: they shifted down when "Color it!"
          appeared): "Find the words" while playing, then "Color it!" in a pink pill, when the pictures are the choices. */}
      <View style={[styles.label, compact && styles.labelCompact, done && styles.labelDone]}>
        <Icon name={done ? 'paletteColor' : 'search'} size={compact ? 16 : 24} color={colors.ink} strokeWidth={done ? 3 : 4} />
        <Text style={[styles.labelText, compact && styles.labelTextCompact]} numberOfLines={1} adjustsFontSizeToFit>
          {done ? S.play.colorIt : S.pick.words}
        </Text>
      </View>
      {round.items.map((item, i) => (
        <Clue
          key={item.page}
          item={item}
          paint={found.has(i) ? paints[i]! : null}
          compact={compact}
          playKey={confetti}
          delayMs={i * 150}
          onColor={done ? () => router.push({ pathname: '/color/[pageId]', params: { pageId: item.page } }) : undefined}
        />
      ))}
    </View>
  );
  const overlay = <ConfettiLayer playKey={confetti} onDone={() => setConfetti(null)} />;

  const grid = (
    <View style={styles.gridArea}>
      {/* A hint never sits on a word already found (it may have been found since the hint appeared). */}
      <WordGrid
        key={round.id}
        puzzle={puzzle}
        painted={painted}
        paint={paints[found.size] ?? paints[0]!}
        hint={hint && !painted.has(`${hint.row},${hint.col}`) ? hint : null}
        enabled={!done}
        onDrag={onDrag}
        onTouch={touch}
      />
    </View>
  );

  // A phone in landscape: back, the sizes and the tick down a side rail, as Memory Pairs does.
  if (compact) {
    return (
      <Screen scenery="sky" bottomPadding={8} overHomeBar overlay={overlay}>
        <View style={styles.body}>
          <SideRail>
            {back}
            {sizePicker}
            {done && nextButton}
          </SideRail>
          <View style={[styles.left, styles.leftCompact]}>{clues}</View>
          {grid}
        </View>
      </Screen>
    );
  }
  return (
    <Screen scenery="sky" bottomPadding={8} overlay={overlay}>
      <View style={styles.topBar}>
        {back}
        {sizePicker}
        <RainbowTitle title={S.home.words} />
        {nextButton}
      </View>
      <View style={styles.body}>
        <View style={styles.left}>{clues}</View>
        {grid}
      </View>
    </Screen>
  );
}

/**
 * A clue: the picture with its word under it; line art until found, then in colour with the word painted. Once the round
 * is done (`onColor`), it is a button: a pink palette badge in its corner and a gentle wiggle say "tap me to colour".
 */
function Clue({
  item,
  paint,
  compact,
  playKey,
  delayMs,
  onColor,
}: {
  item: WordItem;
  paint: FillStyle | null;
  compact: boolean;
  /** All words found: the clue's picture makes its theme's little move (docs/UX.md "Picture moves"). */
  playKey: number | null;
  delayMs: number;
  onColor?: () => void;
}) {
  const page = getPage(item.page);
  const fills = useMemo(() => foundFills(item), [item]);
  const reduce = useReducedMotion();
  const scale = useSharedValue(1);
  const tilt = useSharedValue(0);
  useEffect(() => {
    if (paint && !reduce) scale.set(withSequence(withTiming(1.15, { duration: 160 }), withSpring(1)));
  }, [paint, reduce, scale]);
  useEffect(() => {
    if (!onColor || reduce) {
      tilt.set(0);
      return;
    }
    tilt.set(withRepeat(withSequence(withTiming(-2.5, { duration: 220 }), withTiming(2.5, { duration: 440 }), withTiming(0, { duration: 220 }), withTiming(0, { duration: 900 })), -1));
  }, [onColor, reduce, tilt]);
  const style = useAnimatedStyle(() => ({ transform: [{ scale: scale.get() }, { rotate: `${tilt.get()}deg` }] }));
  const letters = Array.from(item.word);
  // Letter tiles as big as fit across the card (owner 2026-12-28: six-letter words ran off a phone's card): the card's
  // inside is its column's width less its borders and padding, shared by the letters and the 2 pt gaps between them.
  const inside = compact ? LEFT_W.compact - 2 * 3 - 2 * 3 : LEFT_W.full - 2 * 3 - 2 * 6;
  const tile = Math.min(compact ? 18 : 32, Math.floor((inside - 2 * (letters.length - 1)) / letters.length));
  const card = (pressed: boolean) => (
    <Animated.View style={[styles.clue, compact && styles.clueCompact, onColor && styles.clueChoice, style, pressed && styles.cluePressed]}>
      <View style={styles.cluePicture}>
        {page && (
          <PictureMotionView motion={themeMotion(page.themeId)} playKey={playKey} delayMs={delayMs} style={styles.fill}>
            <PageThumbnail page={page} fills={paint ? fills : undefined} fit="content" style={styles.fill} />
          </PictureMotionView>
        )}
      </View>
      <View style={styles.clueWord}>
        {letters.map((l, i) => (
          <View key={i} style={[styles.clueLetter, { width: tile, height: tile, borderRadius: tile * 0.25 }]}>
            {paint && (
              <View style={styles.dot}>
                <PaintDot fill={paint} size={tile * 0.92} />
              </View>
            )}
            <Text style={[styles.clueLetterText, { fontSize: tile * 0.62 }]} allowFontScaling={false}>
              {l}
            </Text>
          </View>
        ))}
      </View>
      {onColor && (
        <View style={[styles.badge, compact && styles.badgeCompact]}>
          <Icon name="paletteColor" size={compact ? 18 : 26} color={colors.ink} strokeWidth={3} />
        </View>
      )}
    </Animated.View>
  );
  if (!onColor) {
    return (
      <View style={styles.clueSlot} accessible accessibilityLabel={paint ? S.words.foundWord(item.word) : S.words.findWord(item.word)}>
        {card(false)}
      </View>
    );
  }
  return (
    <Tappable style={styles.clueSlot} accessibilityRole="button" accessibilityLabel={`${S.play.colorIt} ${item.word}`} onPress={onColor}>
      {({ pressed }) => card(pressed)}
    </Tappable>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  topBar: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12, gap: 16 },
  body: { flex: 1, flexDirection: 'row', gap: 12 },
  left: { width: LEFT_W.full, gap: 10 },
  leftCompact: { width: LEFT_W.compact, gap: 6 },
  clues: { flex: 1, gap: 8 },
  cluesCompact: { gap: 5 },
  clue: { flex: 1, padding: 6, gap: 4, borderRadius: 20, backgroundColor: colors.bgCard, borderWidth: 3, borderBottomWidth: 6, borderColor: colors.sand, alignItems: 'center' },
  clueCompact: { padding: 3, gap: 2, borderRadius: 12, borderBottomWidth: 4 },
  cluePicture: { flex: 1, alignSelf: 'stretch' },
  clueWord: { flexDirection: 'row', gap: 2 },
  clueLetter: { alignItems: 'center', justifyContent: 'center', backgroundColor: '#FFFFFF', borderWidth: 2, borderColor: colors.sand, overflow: 'hidden' },
  clueLetterText: { fontFamily: roundedFont, fontWeight: '900', color: colors.ink },
  dot: { position: 'absolute' },
  gridArea: { flex: 1 },
  clueSlot: { flex: 1 },
  clueChoice: { borderColor: '#FF6FB1' },
  cluePressed: { opacity: 0.85 },
  badge: {
    position: 'absolute',
    top: -6,
    right: -6,
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FFFFFF',
    borderWidth: 3,
    borderColor: '#FF6FB1',
  },
  badgeCompact: { width: 30, height: 30, borderRadius: 15, borderWidth: 2, top: -4, right: -4 },
  // One fixed height whatever it says, so the cards below never move.
  label: {
    height: 44,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingHorizontal: 10,
    borderRadius: 22,
    borderWidth: 3,
    borderColor: 'transparent',
  },
  labelCompact: { height: 28, gap: 4, paddingHorizontal: 6, borderRadius: 14, borderWidth: 2 },
  labelDone: { backgroundColor: '#FFFFFF', borderColor: '#FF6FB1' },
  labelText: { fontFamily: roundedFont, fontSize: 20, fontWeight: '900', color: colors.ink, flexShrink: 1 },
  labelTextCompact: { fontSize: 13 },
});
