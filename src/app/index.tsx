import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { S } from '@/i18n';
import { HomeTiles } from '@/features/home/HomeTiles';
import { MusicButton } from '@/features/music/MusicButton';
import { useMenuMusic } from '@/features/music/useMenuMusic';
import { openSettings, SettingsButton } from '@/features/settings/SettingsButton';
import { ParentalGate } from '@/ui/ParentalGate';
import { RainbowTitle } from '@/ui/RainbowTitle';
import { buttonDiameter, useCompact } from '@/ui/compact';
import { Screen } from '@/ui/Screen';
import { size } from '@/ui/tokens';

/**
 * Home is three big, obvious actions: color, trace, and color by number. The other activities (free
 * drawing, creations, stickers) and New Pictures keep their routes but are not linked until they are built
 * (docs/ROADMAP.md). Top right: the music button, then the grown-ups' Settings gear (behind the parental gate) in the corner.
 */
export default function Home() {
  useMenuMusic();
  const insets = useSafeAreaInsets();
  // Development builds only: `?gate=1` opens the grown-up gate straight away, for screenshots (like ?demo=).
  const { gate: gateParam } = useLocalSearchParams<{ gate?: string }>();
  const [gate, setGate] = useState(__DEV__ && gateParam === '1');
  // A phone in landscape (src/ui/compact.ts): corner buttons closer to the corner, title and tiles closer together.
  const compact = useCompact();
  const corner = buttonDiameter(CORNER_BUTTON, compact, size.touchMin);
  const top = insets.top + (compact ? 8 : 20);
  const edge = insets.right + (compact ? 10 : 24);
  return (
    <Screen
      overlay={
        gate && (
          <ParentalGate
            prompt={S.gate.toOpenSettings}
            onCancel={() => setGate(false)}
            onPass={() => {
              setGate(false);
              openSettings();
            }}
          />
        )
      }
    >
      <View style={[styles.center, compact && styles.centerCompact]}>
        <RainbowTitle title="Little Color World" big />
        <HomeTiles />
      </View>
      {/* Positioned from the screen's edge (not its padding), so the safe area is added here. */}
      <MusicButton style={[styles.corner, { top, right: edge + corner + (compact ? 10 : 16) }]} />
      <SettingsButton onPress={() => setGate(true)} style={[styles.corner, { top, right: edge }]} />
    </Screen>
  );
}

/** The music and Settings buttons' size (both 72). */
const CORNER_BUTTON = 72;

const styles = StyleSheet.create({
  // Top right, out of the way of the tiles.
  corner: { position: 'absolute' },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 28, paddingBottom: 16 },
  centerCompact: { justifyContent: 'flex-start', gap: 6, paddingBottom: 0 },
});
