import Constants from 'expo-constants';
import { router } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useState, useSyncExternalStore, type ReactNode } from 'react';
import { Linking, ScrollView, StyleSheet, Switch, Text, View } from 'react-native';

import { S } from '@/i18n';
import { useMenuMusic } from '@/features/music/useMenuMusic';
import { saveMusicOn, saveSoundsOn } from '@/persistence/preferencesRepository';
import { areSoundsOn, setSoundsOn, tapFeedback } from '@/ui/feedback';
import { Icon } from '@/ui/Icon';
import type { IconName } from '@/ui/icons';
import { IconButton } from '@/ui/IconButton';
import { isMusicOn, setMusicOn, subscribeMusic } from '@/ui/music';
import { RainbowTitle } from '@/ui/RainbowTitle';
import { Screen } from '@/ui/Screen';
import { colors, roundedFont, tones } from '@/ui/tokens';
import { ToyButton } from '@/ui/ToyButton';

import { APP_STORE_ID, reviewUrl } from './storeLinks';

/**
 * Settings for grown-ups (owner 2026-12-05), behind the parental gate on Home. Sound: the menu music and the button
 * sounds, each saved on the device. A link to write an App Store review. The menu music keeps playing here, so turning
 * it on is heard at once.
 */
export function SettingsScreen() {
  useMenuMusic();
  const db = useSQLiteContext();
  const music = useSyncExternalStore(subscribeMusic, isMusicOn) ?? true;
  const [sounds, setSounds] = useState(areSoundsOn);

  const toggleMusic = (on: boolean) => {
    setMusicOn(on);
    saveMusicOn(db, on).catch((e: unknown) => console.warn('Could not save the music setting', e));
  };
  const toggleSounds = (on: boolean) => {
    setSoundsOn(on);
    setSounds(on);
    // Turning them on answers with a tap, so the grown-up hears what they turned on.
    tapFeedback();
    saveSoundsOn(db, on).catch((e: unknown) => console.warn('Could not save the sounds setting', e));
  };
  const review = () => {
    if (APP_STORE_ID) void Linking.openURL(reviewUrl(APP_STORE_ID)).catch(() => {});
  };

  const version = Constants.expoConfig?.version;

  return (
    <Screen>
      <View style={styles.header}>
        <IconButton icon="back" accessibilityLabel={S.say.back} onPress={() => router.dismissTo('/')} />
        <RainbowTitle title={S.settings.title} />
        <View style={styles.headerSpacer} />
      </View>

      <ScrollView contentContainerStyle={styles.body} showsVerticalScrollIndicator={false}>
        <View style={styles.cards}>
          <Card title={S.settings.sound}>
            <SwitchRow
              icon="music"
              tone="purple"
              title={S.settings.music}
              detail={S.settings.musicDetail}
              value={music}
              onChange={toggleMusic}
            />
            <View style={styles.divider} />
            <SwitchRow
              icon="star"
              tone="orange"
              title={S.settings.sounds}
              detail={S.settings.soundsDetail}
              value={sounds}
              onChange={toggleSounds}
            />
            <Text style={styles.note}>{S.settings.silent}</Text>
          </Card>

          {(APP_STORE_ID || __DEV__) && (
            <Card title={S.settings.reviewTitle}>
              <Text style={styles.detail}>{S.settings.reviewBody}</Text>
              <ToyButton
                accessibilityLabel={S.settings.reviewSay}
                onPress={review}
                disabled={!APP_STORE_ID}
                tone="yellow"
                style={styles.reviewButton}
                contentStyle={styles.reviewFace}
              >
                <Icon name="star" size={30} color={tones.yellow.icon} />
                <Text style={styles.reviewText}>{S.settings.review}</Text>
              </ToyButton>
              {!APP_STORE_ID && (
                <Text style={styles.devNote}>
                  Developer build: set APP_STORE_ID in src/features/settings/storeLinks.ts. Hidden in release builds
                  until then.
                </Text>
              )}
            </Card>
          )}
        </View>

        <Text style={styles.footer}>
          {S.settings.promise}
          {version ? `  ·  ${S.settings.version(version)}` : ''}
        </Text>
      </ScrollView>
    </Screen>
  );
}

function Card({ title, children }: { title: string; children: ReactNode }) {
  return (
    <View style={styles.card}>
      <Text style={styles.cardTitle}>{title}</Text>
      {children}
    </View>
  );
}

function SwitchRow({
  icon,
  tone,
  title,
  detail,
  value,
  onChange,
}: {
  icon: IconName;
  tone: 'purple' | 'orange';
  title: string;
  detail: string;
  value: boolean;
  onChange: (on: boolean) => void;
}) {
  return (
    <View style={styles.row}>
      <View style={[styles.badge, { backgroundColor: tones[tone].face, borderBottomColor: tones[tone].lip }]}>
        <Icon name={icon} size={30} color="#FFFFFF" strokeWidth={4.5} />
      </View>
      <View style={styles.rowText}>
        <Text style={styles.rowTitle}>{title}</Text>
        <Text style={styles.detail}>{detail}</Text>
      </View>
      <Switch
        value={value}
        onValueChange={onChange}
        trackColor={{ true: colors.confirm, false: colors.sand }}
        accessibilityLabel={title}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between' },
  headerSpacer: { width: 80 }, // mirrors the back button so the title stays centered
  body: { flexGrow: 1, justifyContent: 'center', paddingVertical: 16, gap: 20 },
  // Both cards stretch to the taller one's height (owner 2026-12-05: same size).
  cards: { flexDirection: 'row', gap: 24, justifyContent: 'center', alignItems: 'stretch' },
  card: {
    flex: 1,
    maxWidth: 520,
    padding: 28,
    gap: 14,
    borderRadius: 36,
    backgroundColor: colors.bgCard,
    borderWidth: 4,
    borderBottomWidth: 10,
    borderColor: colors.sand,
  },
  cardTitle: { fontFamily: roundedFont, fontSize: 26, fontWeight: '900', color: colors.ink },
  row: { flexDirection: 'row', alignItems: 'center', gap: 16 },
  badge: { width: 56, height: 56, borderRadius: 28, borderBottomWidth: 5, alignItems: 'center', justifyContent: 'center' },
  rowText: { flex: 1, gap: 2 },
  rowTitle: { fontFamily: roundedFont, fontSize: 20, fontWeight: '800', color: colors.ink },
  detail: { fontSize: 15, lineHeight: 20, color: colors.inkSoft },
  divider: { height: 2, backgroundColor: colors.bgApp, borderRadius: 1 },
  note: { fontSize: 14, color: colors.inkSoft, marginTop: 4 },
  reviewButton: { height: 72, alignSelf: 'flex-start', marginTop: 4 },
  reviewFace: { flexDirection: 'row', gap: 10, paddingHorizontal: 28 },
  reviewText: { fontFamily: roundedFont, fontSize: 22, fontWeight: '800', color: tones.yellow.icon },
  devNote: { fontSize: 13, color: '#C4572E' },
  footer: { textAlign: 'center', fontSize: 15, color: colors.inkSoft },
});
