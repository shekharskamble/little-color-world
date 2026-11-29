import { router } from 'expo-router';
import type { ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View, useWindowDimensions } from 'react-native';

import { getDotsItem } from '@/content/dots';
import { getNumberItem } from '@/content/numbers';
import { getPage } from '@/content/registry';
import { getRevealItem } from '@/content/reveal';
import { getTrace, TRACE_FRAME } from '@/content/traces';
import { referenceFills, savedLabels } from '@/engine/colorByNumber/colorByNumber';
import type { FillMap } from '@/engine/coloring/history';
import { revealFills } from '@/engine/reveal/reveal';
import { DotsThumbnail } from '@/features/dots/DotsThumbnail';
import { NumberLabels } from '@/features/numbers/NumberLabels';
import { RevealCover } from '@/features/reveal/RevealCover';
import { traceGeometry, TraceInk } from '@/features/tracing/TraceInk';
import { PageThumbnail } from '@/render/PageThumbnail';
import { roundedFont } from '@/ui/tokens';

/** The pictures the tiles peek at. */
const COLOR_PEEK = 'number-unicorn-wings';
const TRACE_PEEK = 'trace-upper-a';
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
} as const;

/** The original tile (owner 2026-11-28: "keep the original button size"): 320 wide, its picture 236 tall. */
const TILE = 320;
const PICTURE = 236 / 320;
const GAP = 36;
const ROW_GAP = 28;
/** A tile's height beyond its picture: frame padding, border and the word. */
const CHROME = 74;
/** Screen height taken by the title, the gap under it and the screen's padding. */
const ABOVE = 210;
/** Screen width taken by the edges and the screen's padding. */
const SIDE = 64;

/**
 * Home's activities as tiles (docs/UX.md "Home"), each a sneak peek of what's inside: a coloured-in picture, a letter
 * half traced, a picture half coloured with its numbers showing on the top row; a picture half rubbed out of a blank
 * page and dots half joined, centred under them. Owner 2026-11-28: no icons, no button lip, lighter colours, the
 * original tile size. Tiles shrink only on a screen too short for two rows of full-size ones.
 */
export function HomeTiles() {
  const color = colorPeek();
  const trace = tracePeek();
  const number = numberPeek();
  const reveal = revealPeek();
  const dots = dotsPeek();
  const { width, height } = useWindowDimensions();
  const fitsHeight = (height - ABOVE - ROW_GAP - CHROME * 2) / (PICTURE * 2);
  const fitsWidth = (width - SIDE * 2 - GAP * 2) / 3;
  const tile = Math.floor(Math.min(TILE, fitsHeight, fitsWidth));

  return (
    <View style={styles.rows}>
      <View style={styles.row}>
        <Tile label="Color" pastel="pink" width={tile} onPress={() => router.push('/themes')}>
          {color && <PageThumbnail page={color.page} fills={color.fills} fit="content" style={styles.peek} />}
        </Tile>
        <Tile label="Trace" pastel="blue" width={tile} onPress={() => router.push('/trace')}>
          {trace && (
            <PageThumbnail
              page={trace.page}
              frame={TRACE_FRAME}
              overlay={<TraceInk item={trace.item} state={trace.state} dots />}
              style={styles.peek}
            />
          )}
        </Tile>
        <Tile label="Color by Number" pastel="lilac" width={tile} onPress={() => router.push('/numbers')}>
          {number && (
            <PageThumbnail
              page={number.page}
              fills={number.fills}
              fit="content"
              overlay={<NumberLabels item={number.item} labels={number.labels} fills={number.fills} grow={1.8} />}
              style={styles.peek}
            />
          )}
        </Tile>
      </View>
      <View style={styles.row}>
        <Tile label="Magic Reveal" pastel="mint" width={tile} onPress={() => router.push('/reveal')}>
          {reveal && (
            <PageThumbnail
              page={reveal.page}
              fills={reveal.fills}
              fit="content"
              overlay={<RevealCover page={reveal.page} rubs={[REVEAL_PEEK_RUB]} />}
              style={styles.peek}
            />
          )}
        </Tile>
        <Tile label="Dot to Dot" pastel="peach" width={tile} onPress={() => router.push('/dots')}>
          {dots && <DotsThumbnail dots={dots.dots} page={dots.page} joined={DOTS_PEEK_JOINED} style={styles.peek} />}
        </Tile>
      </View>
    </View>
  );
}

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

type TileProps = { label: string; pastel: keyof typeof PASTELS; width: number; onPress: () => void; children: ReactNode };

function Tile({ label, pastel, width, onPress, children }: TileProps) {
  const p = PASTELS[pastel];
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress}>
      {({ pressed }) => (
        <View style={[styles.tile, { width, backgroundColor: p.face, borderColor: p.edge, transform: [{ scale: pressed ? 0.96 : 1 }] }]}>
          <View style={[styles.picture, { height: width * PICTURE }]}>{children}</View>
          <Text style={[styles.label, { color: p.text, fontSize: 29 * (width / TILE) }]} numberOfLines={1} adjustsFontSizeToFit>
            {label}
          </Text>
        </View>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  rows: { gap: ROW_GAP, alignItems: 'center' },
  row: { flexDirection: 'row', gap: GAP },
  tile: { padding: 14, paddingBottom: 10, gap: 8, borderRadius: 36, borderWidth: 4, alignItems: 'center' },
  picture: { alignSelf: 'stretch', borderRadius: 24, backgroundColor: '#FFFFFF', overflow: 'hidden' },
  peek: { flex: 1 },
  label: { fontFamily: roundedFont, fontWeight: '900', letterSpacing: 0.3 },
});
