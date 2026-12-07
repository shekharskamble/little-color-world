/**
 * The app's languages (owner 2026-12-06, docs/ROADMAP.md "Localisation"). The app follows the iPad's language; a
 * parent can pick another for this app alone in iOS Settings (iOS's per-app language), so there is no picker here.
 *
 * Pure TS: the device's list comes from src/i18n/index.ts.
 */
export const LANGUAGES = ['en', 'en-GB', 'es', 'de', 'fr', 'pt-BR', 'ja', 'ko', 'zh-Hant'] as const;
export type Lang = (typeof LANGUAGES)[number];

/** Countries that spell "colour": UK, Ireland, Australia, New Zealand, South Africa. */
const COLOUR_REGIONS = new Set(['GB', 'IE', 'AU', 'NZ', 'ZA']);
/** Chinese written with Traditional characters (Taiwan, Hong Kong, Macau). Simplified Chinese is not offered yet. */
const HANT_REGIONS = new Set(['TW', 'HK', 'MO']);

/**
 * The first of the device's preferred languages (BCP 47 tags such as "de-AT", "zh-Hant-TW", "en_GB") that the app
 * has, else English. A language the app lacks is skipped, as iOS does, so a parent whose list is
 * Simplified Chinese then English gets English.
 */
export function pickLanguage(preferred: readonly string[]): Lang {
  for (const tag of preferred) {
    const parts = tag.replace(/_/g, '-').split('-');
    const base = parts[0]?.toLowerCase();
    const rest = parts.slice(1);
    const region = rest.find((p) => /^[A-Za-z]{2}$/.test(p))?.toUpperCase();
    const script = rest.find((p) => /^[A-Za-z]{4}$/.test(p))?.toLowerCase();
    switch (base) {
      case 'en':
        return region && COLOUR_REGIONS.has(region) ? 'en-GB' : 'en';
      case 'es':
        return 'es';
      case 'de':
        return 'de';
      case 'fr':
        return 'fr';
      case 'pt':
        return 'pt-BR';
      case 'ja':
        return 'ja';
      case 'ko':
        return 'ko';
      case 'zh':
        if (script === 'hant' || (!script && region && HANT_REGIONS.has(region))) return 'zh-Hant';
        continue;
      default:
        continue;
    }
  }
  return 'en';
}
