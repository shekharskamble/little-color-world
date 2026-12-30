import {
  addDay,
  addFinished,
  countsAsColored,
  hideCard,
  localDay,
  mayAskRating,
  NEW_GROWN_UPS,
  showsCard,
  type GrownUps,
} from './grownUpsCard';

const DAY = 24 * 60 * 60 * 1000;
const NOW = new Date(2027, 0, 20, 9).getTime();
const finish = (s: GrownUps, n: number) => Array.from({ length: n }).reduce<GrownUps>((a) => addFinished(a), s);
const days = (s: GrownUps, ...d: string[]) => d.reduce(addDay, s);
const settled = days(finish(NEW_GROWN_UPS, 5), 'a', 'b', 'c');

describe('the For grown-ups card', () => {
  it('waits for 5 finished things on 3 different days', () => {
    expect(showsCard(NEW_GROWN_UPS, NOW)).toBe(false);
    expect(showsCard(days(finish(NEW_GROWN_UPS, 7), 'a', 'b'), NOW)).toBe(false);
    expect(showsCard(days(finish(NEW_GROWN_UPS, 4), 'a', 'b', 'c', 'd'), NOW)).toBe(false);
    expect(showsCard(days(finish(NEW_GROWN_UPS, 5), 'a', 'a', 'b'), NOW)).toBe(false);
    expect(showsCard(settled, NOW)).toBe(true);
  });

  it('counts a coloured picture once, however often it is opened', () => {
    const twice = addFinished(addFinished(NEW_GROWN_UPS, 'color:dino'), 'color:dino');
    expect(twice.finished).toBe(1);
    expect(addFinished(twice, 'color:cat').finished).toBe(2);
  });

  it('hides for 14 days, returns three times, then stays away', () => {
    let s = settled;
    let now = NOW;
    for (let i = 0; i < 3; i++) {
      s = hideCard(s, now);
      expect(showsCard(s, now + 13 * DAY)).toBe(false);
      now += 14 * DAY;
      expect(showsCard(s, now)).toBe(true);
    }
    s = hideCard(s, now);
    expect(showsCard(s, now + 365 * DAY)).toBe(false);
  });

  it('never returns once a grown-up opened Settings from it', () => {
    expect(showsCard({ ...settled, opened: true }, NOW + 365 * DAY)).toBe(false);
  });

  it('asks for a rating once per version, only when settled in', () => {
    expect(mayAskRating(NEW_GROWN_UPS, '1.2.0')).toBe(false);
    expect(mayAskRating(settled, '1.2.0')).toBe(true);
    expect(mayAskRating({ ...settled, askedVersion: '1.2.0' }, '1.2.0')).toBe(false);
    expect(mayAskRating({ ...settled, askedVersion: '1.2.0' }, '1.3.0')).toBe(true);
  });

  it('writes local days', () => {
    expect(localDay(new Date(2027, 0, 5, 23, 59))).toBe('2027-01-05');
  });
});

describe('countsAsColored', () => {
  const required = ['a', 'b', 'c', 'd', 'e', 'f', 'g'];
  it('needs 5 parts of a picture', () => {
    expect(countsAsColored(new Set(['a', 'b', 'c', 'd']), required, false)).toBe(false);
    expect(countsAsColored(new Set(['a', 'b', 'c', 'd', 'e']), required, false)).toBe(true);
  });
  it('needs every part of a picture with fewer than 5', () => {
    expect(countsAsColored(new Set(['a']), ['a', 'b'], false)).toBe(false);
    expect(countsAsColored(new Set(['a', 'b']), ['a', 'b'], false)).toBe(true);
  });
  it('counts a drawing with any part coloured, never a blank one', () => {
    expect(countsAsColored(new Set(['a']), required, true)).toBe(true);
    expect(countsAsColored(new Set(), required, true)).toBe(false);
    expect(countsAsColored(new Set(), [], false)).toBe(false);
  });
});
