import { loadMusicOn, loadSoundsOn } from '@/persistence/preferencesRepository';
import type { SqlDatabase } from '@/persistence/sql';
import { setSoundsOn } from '@/ui/feedback';
import { setMusicOn } from '@/ui/music';

/**
 * Reads the grown-ups' saved choices (Settings, src/features/settings) once the database is ready, at launch. The music
 * stays silent until this has run, so a child who had it turned off never hears a burst of it. If the read fails, both
 * stay on: sound is the default.
 */
export async function loadSettings(db: SqlDatabase): Promise<void> {
  const [music, sounds] = await Promise.all([loadMusicOn(db), loadSoundsOn(db)]).catch((e: unknown) => {
    console.warn('Could not load the settings', e);
    return [true, true] as const;
  });
  setSoundsOn(sounds);
  setMusicOn(music);
}
