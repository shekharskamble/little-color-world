import { pickLanguage } from './language';

describe('pickLanguage', () => {
  it.each([
    [['en-US'], 'en'],
    [['en-IN'], 'en'],
    [['en-GB'], 'en-GB'],
    [['en_AU'], 'en-GB'],
    [['es-MX'], 'es'],
    [['es-ES'], 'es'],
    [['de-AT'], 'de'],
    [['fr-CA'], 'fr'],
    [['pt-PT'], 'pt-BR'],
    [['pt-BR'], 'pt-BR'],
    [['ja-JP'], 'ja'],
    [['ko-KR'], 'ko'],
    [['zh-Hant-TW'], 'zh-Hant'],
    [['zh-HK'], 'zh-Hant'],
    [['zh-Hant'], 'zh-Hant'],
  ] as const)('%j → %s', (prefs, lang) => {
    expect(pickLanguage(prefs)).toBe(lang);
  });

  it('skips languages the app lacks, as iOS does', () => {
    expect(pickLanguage(['zh-Hans-CN', 'en-US'])).toBe('en');
    expect(pickLanguage(['nl-NL', 'de-DE', 'en-US'])).toBe('de');
    expect(pickLanguage(['zh-Hans-HK', 'ja'])).toBe('ja');
  });

  it('falls back to English', () => {
    expect(pickLanguage([])).toBe('en');
    expect(pickLanguage(['nl', 'sv'])).toBe('en');
  });
});
