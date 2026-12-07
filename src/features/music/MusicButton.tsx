import { useSQLiteContext } from 'expo-sqlite';
import { useSyncExternalStore } from 'react';
import type { StyleProp, ViewStyle } from 'react-native';

import { S } from '@/i18n';
import { saveMusicOn } from '@/persistence/preferencesRepository';
import { IconButton } from '@/ui/IconButton';
import { isMusicOn, setMusicOn, subscribeMusic } from '@/ui/music';

/**
 * The speaker button on Home (owner 2026-12-05): turns the menu music off and on, and remembers it. Only the music:
 * the button taps and the ta-da keep playing (the device's silent switch turns everything off).
 */
export function MusicButton({ style }: { style?: StyleProp<ViewStyle> }) {
  const db = useSQLiteContext();
  const on = useSyncExternalStore(subscribeMusic, isMusicOn);
  if (on === null) return null;
  const toggle = () => {
    setMusicOn(!on);
    saveMusicOn(db, !on).catch((e: unknown) => console.warn('Could not save the music setting', e));
  };
  return (
    <IconButton
      icon={on ? 'music' : 'musicOff'}
      tone={on ? 'purple' : 'white'}
      diameter={72}
      accessibilityLabel={on ? S.home.musicOff : S.home.musicOn}
      onPress={toggle}
      style={style}
    />
  );
}
