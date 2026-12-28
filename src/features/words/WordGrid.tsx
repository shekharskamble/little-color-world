import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { StyleSheet, Text, View, type LayoutChangeEvent } from 'react-native';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withRepeat, withSequence, withTiming } from 'react-native-reanimated';

import { S } from '@/i18n';
import type { FillStyle } from '@/content/schema/fill';
import { lineOfCells, type Cell, type Puzzle } from '@/engine/wordSearch/puzzle';
import { FillDot } from '@/render/FillDot';
import { colors, roundedFont } from '@/ui/tokens';

type Props = {
  puzzle: Puzzle;
  /** Each found cell's paint ("row,col" → fill). */
  painted: ReadonlyMap<string, FillStyle>;
  /** The paint a drag shows while the finger is down. */
  paint: FillStyle;
  /** A cell to glow softly (the hint), or null. */
  hint: Cell | null;
  enabled: boolean;
  /** The straight line of cells the finger dragged over, when it lifts. */
  onDrag: (cells: Cell[]) => void;
  /** Any touch (resets the hint timer). */
  onTouch: () => void;
};

const key = (c: Cell) => `${c.row},${c.col}`;

/**
 * Word Search's grid (docs/ROADMAP.md D16): big letters on white tiles. Dragging lights up the straight line of letters
 * under the finger in the chosen paint; a found word keeps its paint as a dot behind each letter. A wrong drag simply
 * fades: nothing is marked wrong.
 */
export function WordGrid({ puzzle, painted, paint, hint, enabled, onDrag, onTouch }: Props) {
  const [box, setBox] = useState(0);
  const [live, setLive] = useState<Cell[]>([]);
  const start = useRef<Cell | null>(null);
  /** The line being dragged right now (a ref, since gesture callbacks outlive renders). */
  const line = useRef<Cell[]>([]);
  const cell = box / puzzle.size;
  const latest = useRef({ cell, enabled, onDrag, onTouch, size: puzzle.size });
  useLayoutEffect(() => {
    latest.current = { cell, enabled, onDrag, onTouch, size: puzzle.size };
  });

  const at = (x: number, y: number): Cell => {
    const { cell: c, size } = latest.current;
    return { row: Math.max(0, Math.min(size - 1, Math.floor(y / c))), col: Math.max(0, Math.min(size - 1, Math.floor(x / c))) };
  };

  const pan = usePanGesture({
    minDistance: 0,
    maxPointers: 1,
    runOnJS: true,
    onBegin: (e) => {
      latest.current.onTouch();
      if (!latest.current.enabled || latest.current.cell <= 0) return;
      start.current = at(e.x, e.y);
      line.current = [start.current];
      setLive(line.current);
    },
    onUpdate: (e) => {
      if (!start.current) return;
      line.current = lineOfCells(start.current, at(e.x, e.y), latest.current.size);
      setLive(line.current);
    },
    onFinalize: (e) => {
      const cells = line.current;
      start.current = null;
      line.current = [];
      setLive([]);
      if (cells.length === 0 || e.canceled) return;
      latest.current.onDrag(cells);
    },
  });

  const onLayout = (e: LayoutChangeEvent) => setBox(Math.min(e.nativeEvent.layout.width, e.nativeEvent.layout.height));
  const liveSet = new Set(live.map(key));
  const font = cell * 0.56;

  return (
    <View style={styles.stage} onLayout={onLayout}>
      {box > 0 && (
        <GestureDetector gesture={pan}>
          <View style={[styles.grid, { width: box, height: box }]} accessible accessibilityLabel={S.words.grid}>
            {puzzle.grid.map((row, r) =>
              row.map((letter, c) => {
                const k = `${r},${c}`;
                const fill = painted.get(k);
                const lit = liveSet.has(k);
                const glowing = hint !== null && hint.row === r && hint.col === c;
                return (
                  <View key={k} style={[styles.cell, { left: c * cell, top: r * cell, width: cell, height: cell }]}>
                    <View style={[styles.tile, { borderRadius: cell * 0.22 }]}>
                      {glowing && <HintGlow size={cell * 0.86} />}
                      {(fill || lit) && (
                        <View style={[styles.dot, { opacity: lit && !fill ? 0.55 : 1 }]}>
                          <FillDot fill={fill ?? paint} size={cell * 0.82} />
                        </View>
                      )}
                      <Text style={[styles.letter, { fontSize: font }]} allowFontScaling={false}>
                        {letter}
                      </Text>
                    </View>
                  </View>
                );
              }),
            )}
          </View>
        </GestureDetector>
      )}
    </View>
  );
}

/** A soft glowing ring that breathes (still, with Reduce Motion). */
function HintGlow({ size }: { size: number }) {
  const reduce = useReducedMotion();
  const o = useSharedValue(0.35);
  useEffect(() => {
    if (reduce) {
      o.set(0.7);
      return;
    }
    o.set(withRepeat(withSequence(withTiming(0.9, { duration: 700 }), withTiming(0.3, { duration: 700 })), -1));
  }, [o, reduce]);
  const style = useAnimatedStyle(() => ({ opacity: o.get() }));
  return <Animated.View pointerEvents="none" style={[styles.glow, { width: size, height: size, borderRadius: size / 2 }, style]} />;
}

const styles = StyleSheet.create({
  stage: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  grid: { position: 'relative' },
  cell: { position: 'absolute', padding: 5 },
  tile: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FFFFFF',
    borderWidth: 3,
    borderBottomWidth: 6,
    borderColor: colors.sand,
    overflow: 'hidden',
  },
  dot: { position: 'absolute' },
  glow: { position: 'absolute', backgroundColor: '#FFE48F', borderWidth: 4, borderColor: '#F5B82E' },
  letter: { fontFamily: roundedFont, fontWeight: '900', color: colors.ink },
});
