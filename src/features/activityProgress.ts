import { useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useMemo } from 'react';
import { AppState } from 'react-native';

import { createAutosaver, type Autosaver } from '@/engine/autosave';

/** Progress changes many times a second while a finger moves; it is saved this long after it stops, and on leaving. */
const AUTOSAVE_DELAY_MS = 600;

/**
 * An autosaver for one activity screen (Magic Reveal, Dot to Dot): debounced while playing, and flushed when the app
 * goes to the background, the screen loses focus, or it unmounts.
 */
export function useActivitySaver<T>(save: (value: T) => Promise<void>, what: string): Autosaver<T> {
  const saver = useMemo(() => createAutosaver<T>(save, AUTOSAVE_DELAY_MS, (e) => console.warn(`Could not save ${what}`, e)), [save, what]);
  useEffect(() => {
    const sub = AppState.addEventListener('change', (next) => {
      if (next !== 'active') void saver.flush();
    });
    return () => {
      sub.remove();
      void saver.flush();
    };
  }, [saver]);
  useFocusEffect(
    useCallback(
      () => () => {
        void saver.flush();
      },
      [saver],
    ),
  );
  return saver;
}
