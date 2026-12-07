import type { Lang } from './language';
import type { Strings } from './strings';

/**
 * Names of themes and pictures in the app's language (pure, for tests; the app uses the bound versions in
 * src/i18n/index.ts).
 *
 * Theme names are translated (strings/<lang>.ts `themes`); a theme not listed there (a new download) keeps its English
 * name. Picture names (about 800, plus their subtitles) are English-only for now (owner 2026-12-06: translate the app,
 * not every picture name yet). In other languages an activity's heading shows the picture's theme name instead and
 * drops the subtitle; VoiceOver labels do the same.
 */
export function themeTitleIn(s: Strings, theme: { id: string; title: string }): string {
  return s.themes[theme.id] ?? theme.title;
}

export function pageTitleIn(
  lang: Lang,
  s: Strings,
  page: { title: string; themeId: string },
  themeEnglishTitle: (id: string) => string | undefined,
): string {
  if (lang === 'en' || lang === 'en-GB') return page.title;
  return s.themes[page.themeId] ?? themeEnglishTitle(page.themeId) ?? page.title;
}

export function pageSubtitleIn(lang: Lang, page: { subtitle?: string }): string | undefined {
  return lang === 'en' || lang === 'en-GB' ? page.subtitle : undefined;
}
