import { router } from 'expo-router';
import { useState, type ReactNode } from 'react';
import { StyleSheet, Text, View, useWindowDimensions, type LayoutChangeEvent } from 'react-native';

import { S, lang } from '@/i18n';
import { getDotsItem } from '@/content/dots';
import { getNumberItem } from '@/content/numbers';
import { getPuzzleItem } from '@/content/puzzle';
import { getPage } from '@/content/registry';
import { getRevealItem } from '@/content/reveal';
import { getTrace } from '@/content/traces';
import { referenceFills, savedLabels } from '@/engine/colorByNumber/colorByNumber';
import type { FillMap } from '@/engine/coloring/history';
import { revealFills } from '@/engine/reveal/reveal';
import { DotsThumbnail } from '@/features/dots/DotsThumbnail';
import { DrawPeek, PairsPeek, PuzzlePeek, ShadowPeek, WordPeek } from '@/features/home/GamePeeks';
import { wordLang } from '@/content/wordSearch';
import { NumberLabels } from '@/features/numbers/NumberLabels';
import { RevealCover } from '@/features/reveal/RevealCover';
import { traceGeometry, TraceInk } from '@/features/tracing/TraceInk';
import { PageThumbnail } from '@/render/PageThumbnail';
import { useCompact } from '@/ui/compact';
import { roundedFont } from '@/ui/tokens';
import { Tappable } from '@/ui/Tappable';
import type { PackMode } from '@/content/schema/pack';
import { useNewBadges } from '@/features/content-updates/newBadges';
import { NewBadge } from '@/ui/NewBadge';

/** The pictures the tiles peek at. */
const COLOR_PEEK = 'number-unicorn-wings';
const TRACE_PEEK = 'trace-picture-dino-15';
const NUMBER_PEEK = 'number-mama-duck';
/** Left white with their numbers showing on the Color by Number peek: the two ducklings and their wings. */
const NUMBER_PEEK_OPEN = ['part-2', 'part-3', 'part-4', 'part-5'];
const REVEAL_PEEK = 'reveal-ocean-clownfish';
/** A scribble over the clownfish's front half, page units: the colours show through the white where it ran. */
const REVEAL_PEEK_RUB = [190, 330, 470, 290, 210, 440, 500, 420, 240, 540];
const DOTS_PEEK = 'dots-christmas-tree';
/** Dots joined on the Dot to Dot peek: about half way round. */
const DOTS_PEEK_JOINED = 7;

/** Soft pastel frames that sit gently on the yellow sky; the word takes a deeper shade of the same colour. */
const PASTELS = {
  pink: { face: '#FFD6E7', edge: '#F9B4D0', text: '#C93C7E' },
  blue: { face: '#D4E8FF', edge: '#A9CDF7', text: '#2F67C8' },
  lilac: { face: '#E6DCFF', edge: '#C6B3F5', text: '#6B45C9' },
  mint: { face: '#D3F3E6', edge: '#9EDDC4', text: '#1F8A6C' },
  peach: { face: '#FFE2D3', edge: '#F7BBA0', text: '#C4572E' },
  aqua: { face: '#D3EFF3', edge: '#98D3DD', text: '#1D7A87' },
  lemon: { face: '#FFF1C4', edge: '#F0D27A', text: '#9A6A00' },
  lime: { face: '#E4F4CC', edge: '#BCDD8C', text: '#4A7A12' },
  sand: { face: '#FBE9CF', edge: '#EBC48A', text: '#9A5B12' },
  rose: { face: '#FBDDF0', edge: '#EDB3D8', text: '#A8307F' },
} as const;

/** The original tile (owner 2026-11-28: "keep the original button size"): 320 wide, its picture 236 tall. */
const TILE = 320;
const PICTURE = 236 / 320;
const GAP = 28;
const ROW_GAP = 24;
/**
 * Ten activities in two rows of five (owner 2026-12-28, with Word Search; before: nine in three rows of three with Free
 * Drawing, and eight in two rows of four).
 */
const PER_ROW = 5;
const ROWS = 2;
/** A tile's height beyond its picture: frame padding, border and the word. */
const CHROME = 74;
/** Screen height taken by the title, the gap under it and the screen's padding. */
const ABOVE = 210;
/** Screen width taken by the edges and the screen's padding. */
const SIDE = 64;
/** Compact layout (a phone in landscape, src/ui/compact.ts): gaps between tiles and rows. */
const COMPACT_GAP = 12;
/**
 * A compact tile's height for its width t: the picture, plus its frame and word scaled with the tile (padding 14 + 10,
 * gap 8 and a 29 pt word at line height 1.25, all times t / TILE), plus a 3 pt border on each side.
 */
const COMPACT_TILE_SHARE = PICTURE + (32 + 29 * 1.25) / TILE;

/**
 * The biggest compact tile that fits the rows in a w × h box (measured, since a phone has no room for the iPad's fixed
 * allowance above the tiles). Exported for tests.
 */
export function compactTileWidth(w: number, h: number): number {
  if (w <= 0 || h <= 0) return 0;
  const perHeight = (h - COMPACT_GAP * (ROWS - 1)) / ROWS;
  // A tile is COMPACT_TILE_SHARE × t + 6 tall: solve for the t that fills half the height.
  const byHeight = (perHeight - 6) / COMPACT_TILE_SHARE;
  const byWidth = (w - COMPACT_GAP * (PER_ROW - 1)) / PER_ROW;
  return Math.max(0, Math.floor(Math.min(TILE, byHeight, byWidth)));
}

/**
 * Home's ten activities as tiles in two rows of five (docs/UX.md "Home"; nine without Word Search in Korean and Chinese), each a sneak peek of what's inside: a
 * coloured-in picture, a picture's outline half traced, a picture half coloured with its numbers showing, a picture half rubbed
 * out of its cover; dots half joined, a shadow beside its picture, a puzzle piece sliding out, a matched pair of
 * cards. Owner 2026-11-28: no icons, no button lip, lighter colours. Tiles are as big as the screen allows, at most the
 * original 320 points.
 */
export function HomeTiles() {
  // NEW on a tile while it holds a downloaded picture nobody has opened yet (owner 2026-12-09); it goes once all of
  // them have been opened. Shadow Match and Memory Pairs have no list to open, so they never show it.
  // Only pictures the app still has count, so a leftover row from a removed pack can never leave NEW on for good.
  const badges = useNewBadges();
  const fresh = (mode: PackMode) =>
    [...badges.items].some((key) => key.startsWith(`${mode}:`) && ITEM_EXISTS[mode](key.slice(mode.length + 1)));
  const freshPages = [...badges.pages].some((id) => getPage(id) !== null);
  const color = colorPeek();
  const trace = tracePeek();
  const number = numberPeek();
  const reveal = revealPeek();
  const dots = dotsPeek();
  const { width, height } = useWindowDimensions();
  const compact = useCompact();
  const [box, setBox] = useState({ w: 0, h: 0 });
  const fitsHeight = (height - ABOVE - ROW_GAP * (ROWS - 1) - CHROME * ROWS) / (PICTURE * ROWS);
  const fitsWidth = (width - SIDE * 2 - GAP * (PER_ROW - 1)) / PER_ROW;
  // iPad: as before, from the window. Phone: from the space actually left under the title.
  const tile = compact ? compactTileWidth(box.w, box.h) : Math.floor(Math.min(TILE, fitsHeight, fitsWidth));

  const tiles = [
    <Tile key="color" label={S.home.color} pastel="pink" width={tile} isNew={freshPages} onPress={() => router.push('/themes')}>
      {color && <PageThumbnail page={color.page} fills={color.fills} fit="content" style={styles.peek} />}
    </Tile>,
    <Tile key="draw" label={S.home.draw} pastel="sand" width={tile} onPress={() => router.push('/draw')}>
      <DrawPeek />
    </Tile>,
    <Tile key="numbers" label={S.home.numbers} pastel="lilac" width={tile} isNew={fresh('numbers')} onPress={() => router.push('/numbers')}>
      {number && (
        <PageThumbnail
          page={number.page}
          fills={number.fills}
          fit="content"
          overlay={<NumberLabels item={number.item} labels={number.labels} fills={number.fills} grow={1.8} />}
          style={styles.peek}
        />
      )}
    </Tile>,
    <Tile key="reveal" label={S.home.reveal} pastel="mint" width={tile} isNew={fresh('reveal')} onPress={() => router.push('/reveal')}>
      {reveal && (
        <PageThumbnail
          page={reveal.page}
          fills={reveal.fills}
          fit="content"
          overlay={<RevealCover page={reveal.page} rubs={[REVEAL_PEEK_RUB]} />}
          style={styles.peek}
        />
      )}
    </Tile>,
    <Tile key="dots" label={S.home.dots} pastel="peach" width={tile} isNew={fresh('dots')} onPress={() => router.push('/dots')}>
      {dots && <DotsThumbnail dots={dots.dots} page={dots.page} joined={DOTS_PEEK_JOINED} soft style={styles.peek} />}
    </Tile>,
    <Tile key="trace" label={S.home.trace} pastel="blue" width={tile} isNew={fresh('trace')} onPress={() => router.push('/trace')}>
      {trace && (
        <PageThumbnail page={trace.page} fit="content" overlay={<TraceInk item={trace.item} state={trace.state} dots />} style={styles.peek} />
      )}
    </Tile>,
    ...(wordLang(lang)
      ? [
          <Tile key="words" label={S.home.words} pastel="rose" width={tile} onPress={() => router.push('/words')}>
            <WordPeek />
          </Tile>,
        ]
      : []),
    <Tile key="shadow" label={S.home.shadow} pastel="aqua" width={tile} onPress={() => router.push('/shadow')}>
      <ShadowPeek />
    </Tile>,
    <Tile key="puzzle" label={S.home.puzzle} pastel="lemon" width={tile} isNew={fresh('puzzle')} onPress={() => router.push('/puzzle')}>
      <PuzzlePeek />
    </Tile>,
    <Tile key="pairs" label={S.home.pairs} pastel="lime" width={tile} onPress={() => router.push('/pairs')}>
      <PairsPeek />
    </Tile>,
  ];
  const rows = (
    <View style={[styles.rows, compact && styles.rowsCompact]}>
      {Array.from({ length: Math.ceil(tiles.length / PER_ROW) }, (_, r) => (
        <View key={r} style={[styles.row, compact && styles.rowCompact]}>
          {tiles.slice(r * PER_ROW, (r + 1) * PER_ROW)}
        </View>
      ))}
    </View>
  );
  if (!compact) return rows;
  const onLayout = (e: LayoutChangeEvent) => setBox({ w: e.nativeEvent.layout.width, h: e.nativeEvent.layout.height });
  return (
    <View style={styles.compactBox} onLayout={onLayout}>
      {tile > 0 && rows}
    </View>
  );
}

const ITEM_EXISTS: Record<PackMode, (id: string) => boolean> = {
  numbers: (id) => getNumberItem(id) !== undefined,
  dots: (id) => getDotsItem(id) !== undefined,
  reveal: (id) => getRevealItem(id) !== undefined,
  puzzle: (id) => getPuzzleItem(id) !== undefined,
  trace: (id) => getTrace(id) !== undefined,
};

function colorPeek() {
  const item = getNumberItem(COLOR_PEEK);
  const page = item && getPage(item.pageId);
  return item && page ? { page, fills: referenceFills(item) } : null;
}

function tracePeek() {
  const item = getTrace(TRACE_PEEK);
  const page = item && getPage(item.colorPageId);
  if (!item || !page) return null;
  // The first stroke done and the second half way, so the crayon line meets the dots still to trace.
  const second = traceGeometry(item).tracks[1];
  return { item, page, state: { stroke: 1, progress: (second?.length ?? 0) / 2 } };
}

function numberPeek() {
  const item = getNumberItem(NUMBER_PEEK);
  const page = item && getPage(item.pageId);
  if (!item || !page) return null;
  const fills: Record<string, FillMap[string]> = { ...referenceFills(item) };
  for (const id of NUMBER_PEEK_OPEN) delete fills[id];
  return { item, page, fills, labels: savedLabels(item) };
}

function revealPeek() {
  const item = getRevealItem(REVEAL_PEEK);
  const page = item && getPage(item.pageId);
  if (!item || !page) return null;
  // No background colour: the white cover would stop at the page's edge where the card shows more than the page.
  const { background: _, ...fills } = revealFills(item);
  return { page, fills };
}

function dotsPeek() {
  const item = getDotsItem(DOTS_PEEK);
  const page = item && getPage(item.pageId);
  return item && page ? { page, dots: item.dots.map(([x, y]) => ({ x, y })) } : null;
}

type TileProps = { label: string; pastel: keyof typeof PASTELS; width: number; onPress: () => void; children: ReactNode; isNew?: boolean };

function Tile({ label, pastel, width, onPress, children, isNew = false }: TileProps) {
  const p = PASTELS[pastel];
  const compact = useCompact();
  // Compact: the frame scales with the tile (compactTileHeight); the iPad keeps its fixed frame.
  const s = width / TILE;
  const frame = compact
    ? { padding: 14 * s, paddingBottom: 10 * s, gap: 8 * s, borderRadius: Math.max(14, 36 * s), borderWidth: 3 }
    : null;
  return (
    <Tappable accessibilityRole="button" accessibilityLabel={isNew ? S.say.isNew(label) : label} onPress={onPress}>
      {({ pressed }) => (
        <View style={[styles.tile, frame, { width, backgroundColor: p.face, borderColor: p.edge, transform: [{ scale: pressed ? 0.96 : 1 }] }]}>
          <View style={[styles.picture, compact && { borderRadius: Math.max(10, 24 * s) }, { height: width * PICTURE }]}>{children}</View>
          <Text style={[styles.label, { color: p.text, fontSize: 29 * (width / TILE) }]} numberOfLines={1} adjustsFontSizeToFit>
            {label}
          </Text>
          {isNew && <NewBadge />}
        </View>
      )}
    </Tappable>
  );
}

const styles = StyleSheet.create({
  rows: { gap: ROW_GAP, alignItems: 'center' },
  rowsCompact: { gap: COMPACT_GAP },
  row: { flexDirection: 'row', gap: GAP },
  rowCompact: { gap: COMPACT_GAP },
  compactBox: { flex: 1, alignSelf: 'stretch', alignItems: 'center', justifyContent: 'center' },
  tile: { padding: 14, paddingBottom: 10, gap: 8, borderRadius: 36, borderWidth: 4, alignItems: 'center' },
  picture: { alignSelf: 'stretch', borderRadius: 24, backgroundColor: '#FFFFFF', overflow: 'hidden' },
  peek: { flex: 1 },
  label: { fontFamily: roundedFont, fontWeight: '900', letterSpacing: 0.3 },
});
