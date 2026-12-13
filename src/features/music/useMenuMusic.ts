import { useFocusEffect } from 'expo-router';
import { useCallback } from 'react';

import { holdActivityMusic, holdMenuMusic } from '@/ui/music';

/**
 * Plays the menu music while this screen is focused (src/ui/music.ts). Call it on Home, every picture picker and
 * Settings; activities use useActivityMusic. Nothing plays until the saved on/off choice is loaded (loadSettings, at launch).
 */
export function useMenuMusic(): void {
  useFocusEffect(useCallback(() => holdMenuMusic(), []));
}

/** Plays the same tune, quieter, while this activity is focused (owner 2026-12-14). Call it in every activity screen. */
export function useActivityMusic(): void {
  useFocusEffect(useCallback(() => holdActivityMusic(), []));
}
