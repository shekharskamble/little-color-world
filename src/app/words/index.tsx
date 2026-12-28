import { Redirect } from 'expo-router';

import { lang } from '@/i18n';
import { wordLang } from '@/content/wordSearch';
import { WordSearchScreen } from '@/features/words/WordSearchScreen';

/**
 * Word Search (docs/ROADMAP.md D16): straight into an endless round. No Word Search in Korean or Chinese (Home has no
 * tile for it there); a stale link goes home.
 */
export default function WordSearch() {
  const wl = wordLang(lang);
  if (!wl) return <Redirect href="/" />;
  return <WordSearchScreen lang={wl} />;
}
