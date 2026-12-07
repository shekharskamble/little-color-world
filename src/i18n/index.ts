import { Platform, Settings } from 'react-native';

import { getPage, getTheme } from '@/content/registry';
import type { TraceItem } from '@/content/schema/trace';

import { pickLanguage, type Lang } from './language';
import { STRINGS, type Strings } from './strings';
import { pageSubtitleIn, pageTitleIn, themeTitleIn } from './titles';

/**
 * The device's preferred languages, most preferred first. On iOS this is AppleLanguages from the app's defaults, which
 * already reflects a per-app language chosen in iOS Settings (changing it there restarts the app, so reading it once
 * at launch is enough). Elsewhere, or if it is missing, the JS engine's locale.
 */
function deviceLanguages(): string[] {
  try {
    if (Platform.OS === 'ios') {
      const list: unknown = Settings.get('AppleLanguages');
      if (Array.isArray(list) && list.every((x) => typeof x === 'string') && list.length > 0) return list as string[];
    }
  } catch {
    // Fall through to the engine's locale.
  }
  try {
    return [Intl.DateTimeFormat().resolvedOptions().locale];
  } catch {
    return [];
  }
}

/** The app's language, fixed for the run (docs/UX.md "Languages"). */
export const lang: Lang = pickLanguage(deviceLanguages());

/** Every word the app shows, in `lang`. */
export const S: Strings = STRINGS[lang];

export function themeTitle(theme: { id: string; title: string }): string {
  return themeTitleIn(S, theme);
}

/** A picture's heading: its own name in English, its theme's name in other languages (src/i18n/titles.ts). */
export function pageTitle(page: { title: string; themeId: string }): string {
  return pageTitleIn(lang, S, page, (id) => getTheme(id)?.title);
}

export function pageSubtitle(page: { subtitle?: string }): string | undefined {
  return pageSubtitleIn(lang, page);
}

/** A Trace picture's name: the coloring page's heading (pageTitle); letters, numbers and shapes keep their own. */
export function traceTitle(item: Pick<TraceItem, 'set' | 'title' | 'colorPageId'>): string {
  const page = item.set === 'pictures' ? getPage(item.colorPageId) : null;
  return page ? pageTitle(page) : item.title;
}
