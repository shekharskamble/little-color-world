import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { S } from '@/i18n';
import { GrownUpsCard, GrownUpsTag } from '@/features/home/GrownUpsCard';
import { HomeTiles } from '@/features/home/HomeTiles';
import { MusicButton } from '@/features/music/MusicButton';
import { useMenuMusic } from '@/features/music/useMenuMusic';
import { grownUpsCardOpened, hideGrownUpsCard, useGrownUpsCard } from '@/features/settings/grownUps';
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
  const { gate: gateParam, grownups } = useLocalSearchParams<{ gate?: string; grownups?: string }>();
  const [gate, setGate] = useState(__DEV__ && gateParam === '1');
  // The quiet card for grown-ups, once a family has settled in (docs/UX.md "For grown-ups card"). `?grownups=1` shows it
  // in development builds.
  const showsGrownUps = useGrownUpsCard() || (__DEV__ && grownups === '1');
  const [fromTag, setFromTag] = useState(false);
  const openGate = (tag: boolean) => {
    setFromTag(tag);
    setGate(true);
  };
  // A phone in landscape (src/ui/compact.ts): corner buttons closer to the corner, title and tiles closer together.
  const compact = useCompact();
  const corner = buttonDiameter(CORNER_BUTTON, compact, size.touchMin);
  const top = insets.top + (compact ? 8 : 20);
  const edge = insets.right + (compact ? 10 : 24);
  // A Dynamic Island phone leaves a strip beside the tiles wide enough for the tag; on others it goes under them.
  const besideTiles = compact && insets.right >= 58;
  return (
    <Screen
      overlay={
        gate && (
          <ParentalGate
            prompt={S.gate.toOpenSettings}
            onCancel={() => {
              setGate(false);
              // The phone's tag has no room for a ✕: closing the gate hides it for a while instead.
              if (fromTag) hideGrownUpsCard();
            }}
            onPass={() => {
              setGate(false);
              if (showsGrownUps) grownUpsCardOpened();
              openSettings();
            }}
          />
        )
      }
    >
      <View style={[styles.center, compact && styles.centerCompact, showsGrownUps && !compact && styles.centerWithCard]}>
        <RainbowTitle title="Little Color World" big />
        <HomeTiles />
        {showsGrownUps && !compact && <GrownUpsCard onPress={() => openGate(false)} onHide={() => hideGrownUpsCard()} />}
        {showsGrownUps && compact && !besideTiles && <GrownUpsTag wide onPress={() => openGate(true)} />}
      </View>
      {/* Positioned from the screen's edge (not its padding), so the safe area is added here. */}
      <MusicButton style={[styles.corner, { top, right: edge + corner + (compact ? 10 : 16) }]} />
      <SettingsButton onPress={() => openGate(false)} style={[styles.corner, { top, right: edge }]} />
      {showsGrownUps && besideTiles && (
        <GrownUpsTag onPress={() => openGate(true)} style={[styles.corner, { top: top + corner + 14, right: 6 }]} />
      )}
    </Screen>
  );
}

/** The music and Settings buttons' size (both 72). */
const CORNER_BUTTON = 72;

const styles = StyleSheet.create({
  // Top right, out of the way of the tiles.
  corner: { position: 'absolute' },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 28, paddingBottom: 16 },
  // Less air, so the card fits under the tiles on an iPad mini too.
  centerWithCard: { gap: 18, paddingBottom: 0 },
  centerCompact: { justifyContent: 'flex-start', gap: 6, paddingBottom: 0 },
});
