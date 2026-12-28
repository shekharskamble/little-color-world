import { useMemo } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import type { ColoringPage } from '@/content/schema/page';
import type { FillMap, Stroke } from '@/engine/coloring/history';
import { PageThumbnail } from '@/render/PageThumbnail';
import { lang } from '@/i18n';
import { randomRound, wordItems, wordLang, wordSearchRules } from '@/content/wordSearch';
import { cellsOf, lettersOf, makePuzzle } from '@/engine/wordSearch/puzzle';
import { roundedFont } from '@/ui/tokens';

import { colouredPicture, puzzlePicture } from '@/features/games/pictures';
import { PictureView, ShadowView } from '@/features/games/PictureViews';
import { Icon } from '@/ui/Icon';
import { useCompact } from '@/ui/compact';

/** The pictures the game tiles peek at. */
const SHADOW_PEEK = 'number-rocket';
const PUZZLE_PEEK = 'puzzle-animal-01';
const PAIRS_PEEK = 'number-hot-air-balloon';
const CARD_BACK = '#7FCFDB';

/** Shadow Match's peek: a shadow, and beside it the picture that fits it. */
export function ShadowPeek() {
  const picture = colouredPicture(SHADOW_PEEK);
  if (!picture) return null;
  return (
    <View style={styles.row}>
      <ShadowView picture={picture} style={styles.half} />
      <PictureView picture={picture} style={styles.half} />
    </View>
  );
}

/** Picture Puzzle's peek: a picture in four pieces, the last one sliding out of place. */
export function PuzzlePeek() {
  const picture = puzzlePicture(PUZZLE_PEEK);
  if (!picture) return null;
  return (
    <View style={styles.fill}>
      {[0, 1, 2, 3].map((i) => {
        const col = i % 2;
        const row = Math.floor(i / 2);
        const loose = i === 3;
        return (
          <View
            key={i}
            style={[
              styles.piece,
              { left: `${col * 50}%`, top: `${row * 50}%` },
              loose && { transform: [{ translateX: 14 }, { translateY: 10 }, { rotate: '9deg' }] },
              loose && styles.loose,
            ]}
          >
            <View style={[styles.whole, { left: `${-col * 100}%`, top: `${-row * 100}%` }]}>
              <PictureView picture={picture} full style={styles.fill} />
            </View>
          </View>
        );
      })}
    </View>
  );
}

/** Memory Pairs' peek: two matching cards face up, two face down. */
export function PairsPeek() {
  // Smaller Home tiles on a phone (src/ui/compact.ts): tighter spacing so the four cards stay two by two.
  const compact = useCompact();
  const picture = colouredPicture(PAIRS_PEEK);
  if (!picture) return null;
  const face = <PictureView picture={picture} full style={styles.fill} />;
  const back = (
    <View style={[styles.fill, styles.back]}>
      <Icon name="star" size={30} color="#FFFFFF" />
    </View>
  );
  return (
    <View style={[styles.cards, compact && styles.cardsCompact]}>
      {[face, back, back, face].map((side, i) => (
        <View key={i} style={[styles.card, compact && styles.cardCompact]}>
          {side}
        </View>
      ))}
    </View>
  );
}

/**
 * Free Drawing's peek: a child's wobbly house and sun, the roof and sun coloured in and the wall being scribbled pink,
 * so the tile says "draw it, then colour it". Drawn here as a tiny page (no artwork file).
 */
const DRAW_PEEK: ColoringPage = {
  schemaVersion: 1,
  id: 'draw-peek',
  version: 1,
  themeId: 'drawings',
  title: 'Draw',
  ageBand: 'all',
  viewBox: [0, 0, 400, 300],
  background: '#FFFFFF',
  outlineColor: '#1E1B2E',
  regions: [
    { id: 'roof', d: 'M88 152 Q128 112 170 80 Q212 114 252 150 Q170 154 88 152 Z', fillRule: 'nonzero', locked: false },
    { id: 'wall', d: 'M106 150 Q104 200 107 250 Q170 253 234 249 Q236 200 233 151 Z', fillRule: 'nonzero', locked: false },
    { id: 'door', d: 'M150 250 Q149 220 151 192 Q170 189 189 193 Q191 220 190 250 Z', fillRule: 'nonzero', locked: false },
    { id: 'sun', d: 'M300 40 Q342 41 340 82 Q338 121 300 120 Q259 119 261 80 Q262 40 300 40 Z', fillRule: 'nonzero', locked: false },
  ],
  outline: [
    { d: 'M88 152 Q128 112 170 80 Q212 114 252 150 Q170 154 88 152 Z', strokeWidth: 9, lineCap: 'round', lineJoin: 'round' },
    { d: 'M106 150 Q104 200 107 250 Q170 253 234 249 Q236 200 233 151', strokeWidth: 9, lineCap: 'round', lineJoin: 'round' },
    { d: 'M150 250 Q149 220 151 192 Q170 189 189 193 Q191 220 190 250', strokeWidth: 9, lineCap: 'round', lineJoin: 'round' },
    { d: 'M300 40 Q342 41 340 82 Q338 121 300 120 Q259 119 261 80 Q262 40 300 40 Z', strokeWidth: 9, lineCap: 'round', lineJoin: 'round' },
    {
      d: 'M300 14 V28 M300 132 V146 M234 80 H248 M352 80 H366 M254 34 L264 44 M336 116 L346 126 M346 34 L336 44 M254 126 L264 116',
      strokeWidth: 9,
      lineCap: 'round',
      lineJoin: 'round',
    },
  ],
};
const DRAW_PEEK_FILLS: FillMap = {
  roof: { type: 'solid', color: '#E8453C' },
  sun: { type: 'solid', color: '#FFC93C' },
  door: { type: 'solid', color: '#3A7BEB' },
};
const DRAW_PEEK_STROKES: readonly Stroke[] = [
  { regionId: 'wall', color: '#FF6FB1', width: 16, pen: 'crayon', points: [112, 165, 145, 160, 116, 185, 146, 180, 114, 205, 145, 200, 118, 228, 146, 224] },
];

export function DrawPeek() {
  return <PageThumbnail page={DRAW_PEEK} fills={DRAW_PEEK_FILLS} strokes={DRAW_PEEK_STROKES} fit="content" style={styles.fill} />;
}

/**
 * Word Search's peek: a real grid in the child's language with a word already painted in rainbow dots, so the tile
 * shows the game at a glance. 4 × 4 on the iPad; 3 × 3 with one three-letter word on a phone, where a 4 × 4's letters
 * were too small (owner 2026-12-28).
 */
const WORD_PEEK_PAINT = ['#FF6FB1', '#FFC93C', '#3DBE6B', '#3A7BEB', '#8A5CE6'];
export function WordPeek() {
  const compact = useCompact();
  const puzzle = useMemo(() => wordPeekPuzzle(compact), [compact]);
  if (!puzzle) return null;
  const painted = new Map(cellsOf(puzzle.placements[0]!).map((c, i) => [`${c.row},${c.col}`, WORD_PEEK_PAINT[i % WORD_PEEK_PAINT.length]!]));
  const font = compact ? 22 : 20;
  return (
    <View style={[styles.wordGrid, compact && styles.wordGridCompact]}>
      {puzzle.grid.map((row, r) => (
        <View key={r} style={[styles.wordRow, compact && styles.wordRowCompact]}>
          {row.map((letter, c) => {
            const paint = painted.get(`${r},${c}`);
            return (
              <View key={c} style={[styles.wordCell, paint !== undefined && { backgroundColor: paint, borderColor: paint }]}>
                <Text style={[styles.wordLetter, { fontSize: font }, paint !== undefined && styles.wordLetterOn]} allowFontScaling={false}>
                  {letter}
                </Text>
              </View>
            );
          })}
        </View>
      ))}
    </View>
  );
}

/** The peek's grid: the same every time (seed 1), so the tile never changes under the child's finger. */
function wordPeekPuzzle(compact: boolean) {
  const wl = wordLang(lang);
  if (!wl) return null;
  if (!compact) return randomRound(wl, 4, 1)?.puzzle ?? null;
  const word = wordItems(wl).find((i) => lettersOf(i.word).length === 3)?.word;
  if (!word) return randomRound(wl, 4, 1)?.puzzle ?? null;
  return makePuzzle([word], { size: 3, seed: 1, filler: wordSearchRules.FILLER[wl], blocked: wordSearchRules.BLOCKED[wl] });
}

const styles = StyleSheet.create({
  wordGrid: { flex: 1, padding: 8, gap: 4 },
  wordGridCompact: { padding: 6, gap: 4 },
  wordRow: { flex: 1, flexDirection: 'row', gap: 4 },
  wordRowCompact: { gap: 4 },
  wordCell: { flex: 1, borderRadius: 8, borderWidth: 2, borderColor: '#F3E4BF', backgroundColor: '#FFFFFF', alignItems: 'center', justifyContent: 'center' },
  wordLetter: { fontFamily: roundedFont, fontWeight: '900', color: '#2A2733' },
  wordLetterOn: { color: '#FFFFFF' },
  fill: { flex: 1 },
  row: { flex: 1, flexDirection: 'row', padding: 8, gap: 8 },
  half: { flex: 1 },
  piece: { position: 'absolute', width: '50%', height: '50%', overflow: 'hidden', borderWidth: 1.5, borderColor: '#FFFFFF' },
  loose: { borderWidth: 3, borderRadius: 6, shadowColor: '#2A2733', shadowOpacity: 0.3, shadowRadius: 4, shadowOffset: { width: 0, height: 2 } },
  whole: { position: 'absolute', width: '200%', height: '200%' },
  cards: { flex: 1, flexDirection: 'row', flexWrap: 'wrap', padding: 8, gap: 8 },
  card: { width: '47%', height: '46%', borderRadius: 10, overflow: 'hidden', borderWidth: 2, borderColor: '#F3E4BF' },
  cardsCompact: { padding: 4, gap: 4 },
  cardCompact: { width: '44%', height: '43%', borderRadius: 6 },
  back: { backgroundColor: CARD_BACK, alignItems: 'center', justifyContent: 'center' },
});
