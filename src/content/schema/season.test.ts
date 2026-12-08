/** @jest-environment node */
import CanvasKitInit, { type CanvasKit } from 'canvaskit-wasm';

import christmasJson from '../../../content/seasons/christmas.json';
import halloweenJson from '../../../content/seasons/halloween.json';
import lunarNewYearJson from '../../../content/seasons/lunar-new-year.json';
import { activeSeason, localDay, mergeSeasons, msUntilMidnight, Season } from './season';

const BUILT_IN = [christmasJson, lunarNewYearJson, halloweenJson].map((s) => Season.parse(s));
const [christmas, , halloween] = BUILT_IN as [Season, Season, Season];

function season(id: string, dates: { from: string; to: string }[], version = 1): Season {
  return Season.parse({ schemaVersion: 1, id, version, name: id, dates, sky: ['#000000', '#FFFFFF'], hills: ['#000000', '#FFFFFF'], keep: [], art: [] });
}

describe('activeSeason', () => {
  it.each([
    ['2026-11-30', null],
    ['2026-12-01', 'christmas'],
    ['2026-12-25', 'christmas'],
    ['2027-01-02', 'christmas'],
    ['2027-01-03', null],
    ['2027-02-06', 'lunar-new-year'],
    ['2027-02-21', null],
    ['2027-10-15', 'halloween'],
    ['2027-11-01', 'halloween'],
    ['2027-11-02', null],
    ['2034-12-24', 'christmas'],
  ])('on %s shows %s', (day, id) => {
    expect(activeSeason(BUILT_IN, day)?.id ?? null).toBe(id);
  });

  it('gives an overlap to the season that started later, whatever the order', () => {
    const long = season('long', [{ from: '2027-12-01', to: '2028-01-02' }]);
    const short = season('new-year', [{ from: '2027-12-30', to: '2028-01-01' }]);
    expect(activeSeason([long, short], '2027-12-31')?.id).toBe('new-year');
    expect(activeSeason([short, long], '2027-12-31')?.id).toBe('new-year');
    expect(activeSeason([short, long], '2028-01-02')?.id).toBe('long');
  });
});

describe('mergeSeasons', () => {
  it('lets a newer download replace a built-in season, but not an older one', () => {
    const newer = season('christmas', [{ from: '2026-12-10', to: '2026-12-26' }], christmas.version + 1);
    const older = season('halloween', [{ from: '2026-10-01', to: '2026-10-02' }], 0 + 1);
    const merged = mergeSeasons(BUILT_IN, [newer, older]);
    expect(merged.find((s) => s.id === 'christmas')).toBe(newer);
    expect(merged.find((s) => s.id === 'halloween')).toBe(halloween);
    expect(merged).toHaveLength(3);
  });

  it('adds a downloaded season the app does not have', () => {
    expect(mergeSeasons(BUILT_IN, [season('easter', [{ from: '2027-03-25', to: '2027-03-29' }])])).toHaveLength(4);
  });
});

describe('Season schema', () => {
  const base = { schemaVersion: 1, id: 'x-season', version: 1, name: 'x', sky: ['#000000', '#FFFFFF'], hills: ['#000000', '#FFFFFF'], keep: [], art: [] };

  it.each([
    ['an impossible date', { dates: [{ from: '2027-02-30', to: '2027-03-01' }] }],
    ['a window that ends before it starts', { dates: [{ from: '2027-03-02', to: '2027-03-01' }] }],
    ['an effect this app cannot draw', { dates: [{ from: '2027-03-01', to: '2027-03-02' }], effect: 'fireworks' }],
    [
      'path data that is not just path commands',
      { dates: [{ from: '2027-03-01', to: '2027-03-02' }], titleArt: { viewBox: [10, 10], shapes: [{ d: 'M0 0L1 1<script>', fill: '#000000' }] } },
    ],
    ['a shape with neither fill nor stroke', { dates: [{ from: '2027-03-01', to: '2027-03-02' }], titleArt: { viewBox: [10, 10], shapes: [{ d: 'M0 0L1 1Z' }] } }],
  ])('refuses %s', (_, extra) => {
    expect(Season.safeParse({ ...base, ...extra }).success).toBe(false);
  });
});

describe('calendar helpers', () => {
  it('uses the device calendar day and counts to the next local midnight', () => {
    const now = new Date(2026, 11, 31, 23, 59, 30);
    expect(localDay(now)).toBe('2026-12-31');
    expect(msUntilMidnight(now)).toBe(30_000);
  });
});

describe('built-in season art', () => {
  let ck: CanvasKit;
  beforeAll(async () => {
    ck = await CanvasKitInit({ locateFile: (file) => require.resolve(`canvaskit-wasm/bin/${file}`) });
  });

  const drawings = BUILT_IN.flatMap((s) => [
    ...s.art.map((a, i) => [`${s.id} art ${i}`, a] as const),
    ...(s.titleArt ? [[`${s.id} title`, s.titleArt] as const] : []),
  ]);

  it.each(drawings)('%s parses in Skia and stays inside its viewBox', (_, drawing) => {
    const [w, h] = drawing.viewBox;
    for (const shape of drawing.shapes) {
      const path = ck.Path.MakeFromSVGString(shape.d);
      expect(path).not.toBeNull();
      const [l, t, r, b] = path!.computeTightBounds();
      // Half a stroke may cross the edge; nothing else should.
      const slack = (shape.width ?? 0) / 2 + 0.5;
      expect(l).toBeGreaterThanOrEqual(-slack);
      expect(t).toBeGreaterThanOrEqual(-slack);
      expect(r).toBeLessThanOrEqual(w + slack);
      expect(b).toBeLessThanOrEqual(h + slack);
      path!.delete();
    }
  });
});
