import wordsJson from '../../content/wordsearch.json';
import { lettersOf, makePuzzle, random, type Puzzle } from '../engine/wordSearch/puzzle';
import type { Lang } from '../i18n/language';

/**
 * Word Search content (docs/ROADMAP.md D16): picture words per language from content/wordsearch.json, and endless random
 * rounds for each grid size. Pure (no React), so it is tested.
 */

export type WordLang = 'en' | 'es' | 'de' | 'fr' | 'pt-BR' | 'ja';
type Entry = { theme: string; page: string; colors?: string } & Record<WordLang, string | null>;
/** A picture word: the colouring page it shows, the Color by Number item whose colours it takes when found (if any). */
export type WordItem = { page: string; colors?: string; word: string };
export type WordRound = { id: string; size: number; items: WordItem[]; puzzle: Puzzle };

/** Which word list a language uses; Korean and Chinese have none (no letter grid fits them yet), so no Word Search. */
export function wordLang(lang: Lang): WordLang | null {
  switch (lang) {
    case 'en':
    case 'en-GB':
      return 'en';
    case 'es':
    case 'de':
    case 'fr':
    case 'pt-BR':
    case 'ja':
      return lang;
    default:
      return null;
  }
}

/**
 * Letters for the empty cells: common, friendly letters (no Q, X or Z; no accents, which only appear in the words), and
 * for Japanese the common hiragana.
 */
const FILLER: Record<WordLang, readonly string[]> = {
  en: [...'ABCDEFGHIJKLMNOPRSTUVWY'],
  es: [...'ABCDEFGHIJLMNOPRSTUVY'],
  de: [...'ABCDEFGHIJKLMNOPRSTUVW'],
  fr: [...'ABCDEFGHIJLMNOPRSTUV'],
  'pt-BR': [...'ABCDEFGHIJLMNOPRSTUV'],
  ja: [...'あいうえおかきくけこさすせそたちてとなにのはひふへほまみめもやゆよらりるれろわ'],
};

/**
 * Words that must never show up by accident in a grid, across, down or backwards (docs/ROADMAP.md D16: a kids' app).
 * Kept short and general; a native-speaker check can add to them.
 */
const BLOCKED: Record<WordLang, readonly string[]> = {
  en: ['ASS', 'SEX', 'FUCK', 'FUK', 'SHIT', 'CUM', 'TIT', 'PISS', 'DICK', 'COCK', 'CUNT', 'FAG', 'GAY', 'DIE', 'DEAD', 'KILL', 'HATE', 'POO', 'PEE', 'NAZI', 'RAPE', 'SLUT', 'WHORE', 'BOOB', 'NUDE', 'DUMB', 'UGLY'],
  es: ['PUTA', 'PUTO', 'CULO', 'CACA', 'PEDO', 'MIERDA', 'CAGA', 'MATA', 'MUERTO', 'TONTO', 'POLLA', 'COÑO', 'SEXO', 'PENE', 'TETA'],
  de: ['ARSCH', 'FICK', 'SCHEISS', 'KACK', 'PISS', 'TOD', 'TOT', 'SEX', 'NAZI', 'DOOF', 'BLÖD', 'HURE', 'PENIS', 'TITTE'],
  fr: ['CUL', 'PUTE', 'CACA', 'MERDE', 'CON', 'CONNE', 'PIPI', 'SEXE', 'MORT', 'TUER', 'BITE', 'NAZI', 'NUL'],
  'pt-BR': ['CU', 'PUTA', 'MERDA', 'BOSTA', 'CACA', 'PIPI', 'SEXO', 'MORTE', 'MATA', 'BOBO', 'PICA', 'ROLA', 'TETA', 'NAZI'],
  ja: ['しね', 'くそ', 'ばか', 'うんこ', 'ちんこ', 'まんこ', 'しっこ', 'ころす', 'あほ'],
};

const entries = (wordsJson as { words: Entry[] }).words;

/** The longest word any grid holds (6 × 6). */
const MAX_LETTERS = 6;

/** The three grid sizes (owner 2026-12-28): 4 × 4 is the default. Each size's word count and longest word. */
export const GRID_SIZES = [4, 5, 6] as const;
export type GridSize = (typeof GRID_SIZES)[number];
export const DEFAULT_GRID: GridSize = 4;
const WORDS_FOR: Record<GridSize, number> = { 4: 3, 5: 3, 6: 4 };

/** The picture words for a language: every picture with a word of 2 to 6 letters, in the file's order. */
export function wordItems(lang: WordLang): WordItem[] {
  return entries.flatMap((e) => {
    const word = e[lang];
    if (!word) return [];
    const n = lettersOf(word).length;
    return n >= 2 && n <= MAX_LETTERS ? [{ page: e.page, colors: e.colors, word }] : [];
  });
}

/** Whether two words can share a round: neither inside the other (にわとり holds とり, so "bird" would show twice). */
function compatible(a: string, b: string): boolean {
  const x = lettersOf(a).join('');
  const y = lettersOf(b).join('');
  return !x.includes(y) && !y.includes(x);
}

/**
 * A fresh round (owner 2026-12-28: endless rounds from all the pictures): a random pick of words that fit the size, no
 * two clashing, hidden in a safe grid. `seed` makes it repeatable (tests, and the same round after a reload). Null only if
 * a language has too few words for the size. `keep` carries words over from the last round (see below).
 */
export function randomRound(lang: WordLang, size: GridSize, seed: number, keep: readonly WordItem[] = []): WordRound | null {
  const pool = wordItems(lang).filter((i) => lettersOf(i.word).length <= size);
  const count = WORDS_FOR[size];
  if (pool.length < count) return null;
  const rand = random(seed);
  // Words carried over from the round before (owner 2026-12-28: changing the size should not change every word): the
  // ones that still fit stay, first, and only the rest are picked.
  const kept = keep.filter((k) => lettersOf(k.word).length <= size).slice(0, count);
  for (let attempt = 0; attempt < 20; attempt++) {
    // A shuffled copy, then the first words that do not clash.
    const order = [...pool];
    for (let i = order.length - 1; i > 0; i--) {
      const j = Math.floor(rand() * (i + 1));
      [order[i], order[j]] = [order[j]!, order[i]!];
    }
    const items: WordItem[] = [...kept];
    for (const item of order) {
      if (items.length === count) break;
      if (items.every((t) => t.page !== item.page && compatible(t.word, item.word))) items.push(item);
    }
    if (items.length < count) continue;
    const words = items.map((i) => i.word);
    const puzzle = makePuzzle(words, { size, seed: seed + attempt, filler: FILLER[lang], blocked: BLOCKED[lang] });
    if (puzzle) return { id: `${lang}-${size}-${seed}`, size, items, puzzle };
  }
  return null;
}

/** For tests. */
export const wordSearchRules = { FILLER, BLOCKED };
