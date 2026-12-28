import Constants from 'expo-constants';
import { router } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useState, useSyncExternalStore, type ReactNode } from 'react';
import { Alert, Linking, ScrollView, StyleSheet, Switch, Text, View } from 'react-native';

import { S } from '@/i18n';
import { contentRevision, ownPageCount, ownPagesEnabled, subscribeContent } from '@/content/registry';
import { removeAllOwnPages, setMyPagesOn } from '@/features/my-pages/ownPages';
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
import { HeaderSpacer } from '@/ui/HeaderSpacer';
import { RAIL_BUTTON, useCompact } from '@/ui/compact';
import { SideRail } from '@/ui/SideRail';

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
  // My Pages: off until turned on here (owner 2026-12-28). Re-read when the registry changes.
  useSyncExternalStore(subscribeContent, contentRevision);
  const myPages = ownPagesEnabled();
  const myPageCount = ownPageCount();
  const toggleMyPages = (on: boolean) => {
    setMyPagesOn(db, on).catch((e: unknown) => console.warn('Could not save the My Pages setting', e));
  };
  const deleteAllMyPages = () => {
    Alert.alert(S.myPages.deleteAllTitle, S.myPages.deleteAllBody, [
      { text: S.myPages.cancel, style: 'cancel' },
      {
        text: S.myPages.delete,
        style: 'destructive',
        onPress: () => removeAllOwnPages(db).catch((e: unknown) => console.warn('Could not delete My Pages', e)),
      },
    ]);
  };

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
  // A phone in landscape (docs/IPHONE.md): back in a left column, no title, phone-sized cards, so it all fits without
  // scrolling (owner 2026-12-24). The iPad keeps its title bar and sizes.
  const compact = useCompact();
  const back = <IconButton icon="back" accessibilityLabel={S.say.back} compactDiameter={RAIL_BUTTON} onPress={() => router.dismissTo('/')} />;

  return (
    <Screen>
      {!compact && (
        <View style={styles.header}>
          {back}
          <RainbowTitle title={S.settings.title} />
          <HeaderSpacer />
        </View>
      )}

      <View style={compact ? styles.compactBody : styles.column}>
      {compact && <SideRail>{back}</SideRail>}
      <ScrollView contentContainerStyle={[styles.body, compact && styles.bodyCompact]} showsVerticalScrollIndicator={false}>
        <View style={[styles.cards, compact && styles.cardsCompact]}>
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
            <Text style={[styles.note, compact && styles.noteCompact]}>{S.settings.silent}</Text>
          </Card>

          <Card title={S.myPages.settingTitle}>
            <SwitchRow
              icon="camera"
              tone="pink"
              title={S.myPages.settingTitle}
              detail={S.myPages.settingDetail}
              value={myPages}
              onChange={toggleMyPages}
            />
            {myPageCount > 0 && (
              <ToyButton
                accessibilityLabel={S.myPages.deleteAll}
                onPress={deleteAllMyPages}
                tone="white"
                style={compact ? styles.reviewButtonCompact : styles.reviewButton}
                contentStyle={compact ? styles.reviewFaceCompact : styles.reviewFace}
              >
                <Icon name="trash" size={compact ? 22 : 28} color={tones.white.icon} strokeWidth={4.5} />
                <Text style={[styles.deleteText, compact && styles.reviewTextCompact]}>{S.myPages.deleteAll}</Text>
              </ToyButton>
            )}
          </Card>

          {(APP_STORE_ID || __DEV__) && (
            <Card title={S.settings.reviewTitle}>
              <Text style={[styles.detail, compact && styles.detailCompact]}>{S.settings.reviewBody}</Text>
              <ToyButton
                accessibilityLabel={S.settings.reviewSay}
                onPress={review}
                disabled={!APP_STORE_ID}
                tone="yellow"
                style={compact ? styles.reviewButtonCompact : styles.reviewButton}
                contentStyle={compact ? styles.reviewFaceCompact : styles.reviewFace}
              >
                <Icon name="star" size={compact ? 22 : 30} color={tones.yellow.icon} />
                <Text style={[styles.reviewText, compact && styles.reviewTextCompact]}>{S.settings.review}</Text>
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

        <Text style={[styles.footer, compact && styles.footerCompact]}>
          {S.settings.promise}
          {version ? `  ·  ${S.settings.version(version)}` : ''}
        </Text>
      </ScrollView>
      </View>
    </Screen>
  );
}

function Card({ title, children }: { title: string; children: ReactNode }) {
  const compact = useCompact();
  return (
    <View style={[styles.card, compact && styles.cardCompact]}>
      <Text style={[styles.cardTitle, compact && styles.cardTitleCompact]}>{title}</Text>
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
  tone: 'purple' | 'orange' | 'pink';
  title: string;
  detail: string;
  value: boolean;
  onChange: (on: boolean) => void;
}) {
  const compact = useCompact();
  return (
    <View style={[styles.row, compact && styles.rowCompact]}>
      <View style={[styles.badge, compact && styles.badgeCompact, { backgroundColor: tones[tone].face, borderBottomColor: tones[tone].lip }]}>
        <Icon name={icon} size={compact ? 22 : 30} color="#FFFFFF" strokeWidth={compact ? 3.5 : 4.5} />
      </View>
      <View style={styles.rowText}>
        <Text style={[styles.rowTitle, compact && styles.rowTitleCompact]}>{title}</Text>
        <Text style={[styles.detail, compact && styles.detailCompact]}>{detail}</Text>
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
  deleteText: { fontFamily: roundedFont, fontSize: 20, fontWeight: '800', color: tones.white.icon },
  reviewText: { fontFamily: roundedFont, fontSize: 22, fontWeight: '800', color: tones.yellow.icon },
  devNote: { fontSize: 13, color: '#C4572E' },
  footer: { textAlign: 'center', fontSize: 15, color: colors.inkSoft },
  column: { flex: 1 },
  // Phone (compact) layout, docs/IPHONE.md: everything fits in a 375–440 point tall screen.
  compactBody: { flex: 1, flexDirection: 'row', gap: 10 },
  bodyCompact: { paddingVertical: 2, gap: 8 },
  cardsCompact: { gap: 12 },
  cardCompact: { padding: 14, gap: 8, borderRadius: 22, borderWidth: 3, borderBottomWidth: 6 },
  cardTitleCompact: { fontSize: 18 },
  rowCompact: { gap: 10 },
  badgeCompact: { width: 40, height: 40, borderRadius: 20, borderBottomWidth: 3 },
  rowTitleCompact: { fontSize: 15 },
  detailCompact: { fontSize: 12, lineHeight: 15 },
  noteCompact: { fontSize: 12, marginTop: 0 },
  reviewButtonCompact: { height: 50, alignSelf: 'flex-start' },
  reviewFaceCompact: { flexDirection: 'row', gap: 8, paddingHorizontal: 18 },
  reviewTextCompact: { fontSize: 16 },
  footerCompact: { fontSize: 12 },
});
