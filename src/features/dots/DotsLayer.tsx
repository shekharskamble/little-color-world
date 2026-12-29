import { Circle, DashPathEffect, Group, matchFont, Path, Skia, Text } from '@shopify/react-native-skia';
import { useEffect, useMemo } from 'react';
import { useDerivedValue, useReducedMotion, useSharedValue, withRepeat, withTiming } from 'react-native-reanimated';

import { numberSpots } from '@/engine/dots/dots';
import type { Point } from '@/engine/geometry/path';
import { colors } from '@/ui/tokens';

/** Laid out at this size and scaled to `numberSize`. */
const FONT_SIZE = 64;
const font = matchFont({ fontFamily: 'Helvetica', fontWeight: 'bold', fontSize: FONT_SIZE });

const DOT = 13;
const LINE = 9;
const GO = '#3DBE6B';
const BAND = '#B9A9E8';
const DONE_NUMBER = '#B5ADBF';

type Props = {
  dots: readonly Point[];
  /** How many dots are joined (the first counts from the start). */
  joined: number;
  /** The finger, page units: a stretchy line runs to it from the last joined dot. */
  finger?: Point | null;
  /** Number height in page units (thumbnails use bigger ones so they read when small). */
  numberSize?: number;
  /** Pulses the dot to reach next (the game); thumbnails sit still. */
  lead?: boolean;
  /** Dot size against the numbers: thumbnails use smaller dots so the numbers stand out (owner 2026-11-28). */
  dotScale?: number;
  /**
   * The Home tile's softer look: a thinner line in a warm colour and grey-violet dots and numbers, to sit with the other
   * tiles' art (owner 2026-12-29: the black lines looked too bright). The game and its picture list keep the full ink.
   */
  soft?: boolean;
};

const SOFT_LINE = '#F08A5D';
const SOFT_INK = '#7A7088';

/**
 * Dot to Dot in page units (draw it inside the page transform): the lines joined so far, a stretchy line to the finger,
 * the dots, and each dot's number just outside the shape. The first dot is green (start here); the next one to reach
 * is green too, with a pulsing halo.
 */
export function DotsLayer({ dots, joined, finger = null, numberSize = 30, lead = false, dotScale = 1, soft = false }: Props) {
  const ink = soft ? SOFT_INK : colors.ink;
  const lineWidth = soft ? LINE * 0.6 : LINE;
  const done = joined >= dots.length;
  const lines = useMemo(() => {
    const b = Skia.PathBuilder.Make();
    dots.slice(0, Math.max(1, joined)).forEach((p, i) => (i === 0 ? b.moveTo(p.x, p.y) : b.lineTo(p.x, p.y)));
    if (done) b.close();
    return b.build();
  }, [dots, joined, done]);
  const band = useMemo(() => {
    const from = dots[joined - 1];
    if (!finger || !from || done) return null;
    return Skia.PathBuilder.Make().moveTo(from.x, from.y).lineTo(finger.x, finger.y).build();
  }, [dots, joined, finger, done]);
  // Dots and lines grow with the numbers (thumbnails use big ones so they read when small).
  const k = numberSize / 30;
  const dot = DOT * k * dotScale;
  const spots = useMemo(() => numberSpots(dots, dot + numberSize * 0.75), [dots, dot, numberSize]);
  const scale = numberSize / FONT_SIZE;
  const next = done ? null : dots[joined];

  return (
    <Group>
      {band && (
        <Path path={band} style="stroke" strokeWidth={LINE * k} strokeCap="round" color={BAND}>
          <DashPathEffect intervals={[18, 18]} />
        </Path>
      )}
      <Path path={lines} style="stroke" strokeWidth={lineWidth * k} strokeCap="round" strokeJoin="round" color={soft ? SOFT_LINE : colors.ink} />
      {lead && next && <Halo at={next} />}
      {dots.map((p, i) => {
        const go = !done && (i === 0 ? joined === 1 : i === joined);
        return <Circle key={i} cx={p.x} cy={p.y} r={go ? dot + 5 * k : dot} color={go ? GO : ink} />;
      })}
      {spots.map((s, i) => {
        const text = String(i + 1);
        const width = font.getTextWidth(text);
        return (
          <Group key={i} transform={[{ translateX: s.x }, { translateY: s.y }, { scale }]}>
            <Text x={-width / 2} y={FONT_SIZE * 0.36} text={text} font={font} color={i < joined && i > 0 ? DONE_NUMBER : ink} />
          </Group>
        );
      })}
    </Group>
  );
}

/** A soft green ring that grows and shrinks round the dot to reach next. */
function Halo({ at }: { at: Point }) {
  const still = useReducedMotion();
  const pulse = useSharedValue(0);
  useEffect(() => {
    if (!still) pulse.set(withRepeat(withTiming(1, { duration: 700 }), -1, true));
  }, [pulse, still]);
  const r = useDerivedValue(() => DOT + 14 + pulse.get() * 12);
  return <Circle cx={at.x} cy={at.y} r={r} color={GO} opacity={0.3} />;
}
