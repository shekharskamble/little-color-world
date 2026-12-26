import { Canvas, Circle, LinearGradient, RoundedRect, vec } from '@shopify/react-native-skia';
import { useState } from 'react';
import { Modal, StyleSheet, View, useWindowDimensions, type GestureResponderEvent } from 'react-native';

import { S } from '@/i18n';
import { mixHex } from '@/engine/fills/fills';
import { IconButton } from '@/ui/IconButton';
import { RAIL_BUTTON, useCompact } from '@/ui/compact';
import { colors, radius, shadow } from '@/ui/tokens';

import { FIELD_DARK, FIELD_HUES, FIELD_LIGHT, fieldColor, stepHue, type FieldPoint } from './customColor';

type Props = { start: FieldPoint; onPick: (p: FieldPoint) => void; onCancel: () => void };

const HUE_STOPS = FIELD_HUES.map((_, i) => i / (FIELD_HUES.length - 1));
// The pale-to-dark wash over the hues: the same numbers fieldColor uses, so the paint matches the spot touched.
const WASH = [`rgba(255,255,255,${FIELD_LIGHT})`, 'rgba(255,255,255,0)', 'rgba(0,0,0,0)', `rgba(0,0,0,${FIELD_DARK})`];
const WASH_STOPS = [0, 0.5, 0.5, 1];

/**
 * "Make my own colour" (owner's pick 2026-12-26): a big rainbow field, pale at the top and dark at the bottom. While a
 * finger is down the marker follows it and the big ball shows the colour; lifting the finger paints with that colour and
 * closes the sheet. ✕ keeps the old paint.
 * Mounted only while open, so each opening starts at `start` (the last colour made, or FIELD_START).
 */
export function ColorPickerSheet({ start, onPick, onCancel }: Props) {
  const [p, setP] = useState(start);
  const compact = useCompact();
  const win = useWindowDimensions();
  const w = Math.round(Math.min(win.width * (compact ? 0.52 : 0.6), 760));
  const h = Math.round(Math.min(win.height * (compact ? 0.66 : 0.58), w * 0.62));
  const ball = compact ? 64 : 120;
  const color = fieldColor(p);
  const corner = compact ? 16 : 24;
  const marker = compact ? 15 : 22;

  const at = (e: GestureResponderEvent): FieldPoint => ({ x: clamp01(e.nativeEvent.locationX / w), y: clamp01(e.nativeEvent.locationY / h) });
  const touch = (e: GestureResponderEvent) => setP(at(e));
  // Lifting the finger picks the colour under it and closes the sheet: no ✓ to find (owner 2026-12-26).
  const lift = (e: GestureResponderEvent) => onPick(at(e));

  return (
    <Modal visible transparent animationType="fade" supportedOrientations={['landscape']} onRequestClose={onCancel}>
      <View style={styles.backdrop}>
        <View style={[styles.sheet, compact && styles.sheetCompact]}>
          <View
            style={{ width: w, height: h }}
            accessible
            accessibilityRole="adjustable"
            accessibilityLabel={S.say.colorField}
            accessibilityHint={S.say.useColor}
            accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }, { name: 'activate' }]}
            onAccessibilityAction={(e) => {
              // VoiceOver: swipe up or down steps the hue, double-tap paints with it (there is no ✓ to tap).
              const name = e.nativeEvent.actionName;
              if (name === 'activate') onPick(p);
              else setP((q) => stepHue(q, name === 'increment' ? 1 : -1));
            }}
            onStartShouldSetResponder={() => true}
            onMoveShouldSetResponder={() => true}
            onResponderGrant={touch}
            onResponderMove={touch}
            onResponderRelease={lift}
          >
            <Canvas style={{ width: w, height: h }} pointerEvents="none">
              <RoundedRect x={0} y={0} width={w} height={h} r={corner}>
                <LinearGradient start={vec(0, 0)} end={vec(w, 0)} colors={[...FIELD_HUES]} positions={HUE_STOPS} />
              </RoundedRect>
              <RoundedRect x={0} y={0} width={w} height={h} r={corner}>
                <LinearGradient start={vec(0, 0)} end={vec(0, h)} colors={WASH} positions={WASH_STOPS} />
              </RoundedRect>
              {/* The marker: the colour under the finger in a white ring with an ink edge. */}
              <Circle cx={p.x * w} cy={p.y * h} r={marker + 3} color={colors.ink} />
              <Circle cx={p.x * w} cy={p.y * h} r={marker} color="#FFFFFF" />
              <Circle cx={p.x * w} cy={p.y * h} r={marker - 5} color={color} />
            </Canvas>
          </View>
          <View style={[styles.side, compact && styles.sideCompact]}>
            <View
              style={{ width: ball, height: ball, borderRadius: ball / 2, backgroundColor: color, borderWidth: 3, borderColor: mixHex(color, '#000000', 0.22) }}
              accessible={false}
            />
            <IconButton icon="close" accessibilityLabel={S.say.closeColors} onPress={onCancel} diameter={96} compactDiameter={RAIL_BUTTON} />
          </View>
        </View>
      </View>
    </Modal>
  );
}

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: 'rgba(42,39,51,0.35)', alignItems: 'center', justifyContent: 'center' },
  sheet: { backgroundColor: colors.bgCard, borderRadius: radius.card, padding: 32, flexDirection: 'row', alignItems: 'center', gap: 36, ...shadow },
  sheetCompact: { padding: 14, gap: 16, borderRadius: 24 },
  side: { alignItems: 'center', gap: 28 },
  sideCompact: { gap: 10 },
});
