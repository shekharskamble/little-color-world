import { router } from 'expo-router';
import { useMemo } from 'react';
import { StyleSheet, View } from 'react-native';

import { S } from '@/i18n';
import { listThemes } from '@/content/registry';
import { CatalogGrid } from '@/features/catalog/CatalogGrid';
import { newFirst, useContentRevision, useNewBadges } from '@/features/content-updates/newBadges';
import { IconButton } from '@/ui/IconButton';
import { RainbowTitle } from '@/ui/RainbowTitle';
import { Screen } from '@/ui/Screen';
import { useMenuMusic } from '@/features/music/useMenuMusic';

export default function ThemeSelection() {
  useMenuMusic();
  const revision = useContentRevision();
  const badges = useNewBadges();
  // Themes with newly downloaded pictures come first, with a NEW badge (docs/CONTENT_DELIVERY.md).
  // eslint-disable-next-line react-hooks/exhaustive-deps -- `revision` re-reads the registry after a download
  const themes = useMemo(() => newFirst(listThemes(), (t) => t.id, badges.themes), [badges, revision]);
  return (
    <Screen>
      <View style={styles.header}>
        <IconButton icon="back" accessibilityLabel={S.say.back} onPress={() => router.dismissTo('/')} />
        <RainbowTitle subtitle={S.pick.color} subtitleFontSize={34} />
        <View style={styles.headerSpacer} />
      </View>
      <CatalogGrid themes={themes} newThemeIds={badges.themes} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between' },
  headerSpacer: { width: 80 }, // mirrors the back button so the title stays centered
});
