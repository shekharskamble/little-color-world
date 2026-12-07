import { router } from 'expo-router';
import type { StyleProp, ViewStyle } from 'react-native';

import { S } from '@/i18n';
import { IconButton } from '@/ui/IconButton';

/**
 * The teal gear in Home's top-right corner, beside the music button (owner 2026-12-05). It only opens the parental gate (`onPress`); Home draws the gate over the whole
 * screen and goes to Settings when it is passed (openSettings).
 */
export function SettingsButton({ onPress, style }: { onPress: () => void; style?: StyleProp<ViewStyle> }) {
  return <IconButton icon="settings" tone="teal" diameter={72} accessibilityLabel={S.home.settings} onPress={onPress} style={style} />;
}

export function openSettings(): void {
  router.push('/parents');
}
