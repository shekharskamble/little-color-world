import themes from '../../content/themes.json';

import { LANGUAGES } from './language';
import { STRINGS } from './strings';
import { en } from './strings/en';
import { pageSubtitleIn, pageTitleIn, themeTitleIn } from './titles';

/** Every leaf of `o` as [path, value]. */
function leaves(o: object, path = ''): [string, unknown][] {
  return Object.entries(o).flatMap(([k, v]) =>
    v && typeof v === 'object' ? leaves(v as object, `${path}${k}.`) : [[`${path}${k}`, v] as [string, unknown]],
  );
}

describe.each(LANGUAGES)('%s', (lang) => {
  const s = STRINGS[lang];

  it('has every phrase English has, none empty', () => {
    const mine = new Map(leaves(s));
    for (const [path, value] of leaves(en)) {
      const v = mine.get(path);
      expect([path, typeof v]).toEqual([path, typeof value]);
      if (typeof v === 'string') expect([path, v.trim().length > 0]).toEqual([path, true]);
    }
  });

  it('puts the numbers and names into the phrases that take them', () => {
    expect(s.say.paintNumber(7)).toContain('7');
    expect(s.say.card(3)).toContain('3');
    expect(s.say.pieces(12)).toContain('12');
    expect(s.say.cards(16)).toContain('16');
    expect(s.say.pictures(5)).toContain('5');
    expect(s.say.coloringPage('Rocket')).toContain('Rocket');
    expect(s.say.trace('Rocket')).toContain('Rocket');
    expect(s.say.photoOf('Rocket')).toContain('Rocket');
    expect(s.say.isNew('Space')).toContain('Space');
    expect(s.say.isDone('Space')).toContain('Space');
    expect(s.gate.question(47, '+', 28)).toMatch(/47.*28/);
    expect(s.gate.question(63, '−', 19)).toMatch(/63.*19/);
    expect(s.gate.question(47, '+', 28)).not.toBe(s.gate.question(47, '−', 28));
    expect(s.settings.version('1.2.0')).toContain('1.2.0');
  });

  it('names every theme in the catalog', () => {
    // Hidden themes never show (the internal tracing theme); Shapes is hidden but named anyway.
    for (const t of themes.filter((t) => !t.hidden)) expect([t.id, s.themes[t.id] !== undefined]).toEqual([t.id, true]);
    for (const id of Object.keys(en.themes)) expect([id, s.themes[id] !== undefined]).toEqual([id, true]);
  });
});

describe('titles', () => {
  const page = { title: 'Happy Dino', subtitle: 'Roar!', themeId: 'dinosaurs' };
  const english = (id: string) => (id === 'dinosaurs' ? 'Dinosaurs' : undefined);

  it('keeps picture names in English and uses the theme name elsewhere', () => {
    expect(pageTitleIn('en', STRINGS.en, page, english)).toBe('Happy Dino');
    expect(pageTitleIn('en-GB', STRINGS['en-GB'], page, english)).toBe('Happy Dino');
    expect(pageTitleIn('de', STRINGS.de, page, english)).toBe('Dinosaurier');
    expect(pageSubtitleIn('en', page)).toBe('Roar!');
    expect(pageSubtitleIn('de', page)).toBeUndefined();
  });

  it('falls back to the English theme name for a theme it does not know', () => {
    const fresh = { title: 'Robot', themeId: 'robots' };
    expect(pageTitleIn('de', STRINGS.de, fresh, () => 'Robots')).toBe('Robots');
    expect(themeTitleIn(STRINGS.de, { id: 'robots', title: 'Robots' })).toBe('Robots');
    expect(themeTitleIn(STRINGS.de, { id: 'animals', title: 'Animals' })).toBe('Tiere');
  });
});
