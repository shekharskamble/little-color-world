import { useFocusEffect } from 'expo-router';
import { useCallback } from 'react';

import { holdMenuMusic } from '@/ui/music';

/**
 * Plays the menu music while this screen is focused (src/ui/music.ts). Call it on Home, every picture picker and
 * Settings, never in an activity. Nothing plays until the saved on/off choice is loaded (loadSettings, at launch).
 */
export function useMenuMusic(): void {
  useFocusEffect(useCallback(() => holdMenuMusic(), []));
}
