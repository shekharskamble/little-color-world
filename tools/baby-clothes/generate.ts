// Generates the Baby Clothes pages from the owner's baby clothes clipart (traced with potrace)
// (art/svg/baby-clothes/source/<source>.svg, from ~/Desktop/Little Color World/Baby Clothes/<Source_name>.svg).
//   npx tsx tools/baby-clothes/generate.ts              writes art/svg/baby-clothes/clothes-<id>.svg
//   npx tsx tools/baby-clothes/generate.ts --import     also imports each page (npm run lcw -- page import)
// Converted like the Flowers pages (tools/art/clipart.ts): no background, each picture drawn big and centred.
import { join } from 'node:path';

import { addClipartRegions, Art, loadClipart } from '../art/clipart';
import { ROOT, writePages, type GeneratedPage } from '../art/layered';

const MIN_CORE = Number(process.env.MIN_CORE ?? 1500);
/** Big and centred: a little margin inside the 1024×768 page. */
const FIT = { footY: 0, centerY: 384, height: 690, maxWidth: 930 };

/** `id` makes the page id `clothes-<id>`; `src` is the source file name. `minCore` lowers the size at which solid
 * black is opened up. `target` is the line thickness lines are thinned to. */
type Pic = { id: string; src: string; title: string; subtitle: string; minCore?: number; target?: number };

const PICS: Pic[] = [
  { id: 'onesie', src: 'onesie', title: 'Onesie', subtitle: 'Snug as a bug!' },
  { id: 'romper', src: 'romper', title: 'Romper', subtitle: 'Ready to play!' },
  { id: 'dress', src: 'baby-dress', title: 'Dress', subtitle: 'Twirl, twirl!' },
  { id: 'tutu', src: 'tutu', title: 'Tutu', subtitle: 'Time to dance!' },
  { id: 'skirt', src: 'baby-skirt', title: 'Skirt', subtitle: 'Swish, swish!' },
  { id: 'pants', src: 'baby-pants', title: 'Pants', subtitle: 'One leg, two legs!' },
  { id: 'leggings', src: 'leggings', title: 'Leggings', subtitle: 'Stretchy and comfy!' },
  { id: 'tights', src: 'baby-tights', title: 'Tights', subtitle: 'Wiggle your toes!' },
  { id: 'overalls', src: 'overalls', title: 'Overalls', subtitle: 'With big buttons!' },
  { id: 'pajamas', src: 'footed-pajamas', title: 'Footed Pajamas', subtitle: 'Cosy for bedtime!' },
  { id: 'pajama-set', src: 'two-piece-pajama-set', title: 'Pajama Set', subtitle: 'Sleepy time!' },
  { id: 'sleep-sack', src: 'sleep-sack', title: 'Sleep Sack', subtitle: 'Night, night!' },
  { id: 'swaddle', src: 'swaddle-blanket', title: 'Swaddle', subtitle: 'All wrapped up!' },
  { id: 'kimono-top', src: 'kimono-wrap-top', title: 'Wrap Top', subtitle: 'Soft and wrapped!' },
  { id: 'cardigan', src: 'cardigan-sweater', title: 'Cardigan', subtitle: 'Button it up!' },
  { id: 'hoodie', src: 'hoodie', title: 'Hoodie', subtitle: 'Pull up the hood!' },
  { id: 'jacket', src: 'jacket', title: 'Jacket', subtitle: 'Zip it up!' },
  { id: 'raincoat', src: 'raincoat', title: 'Raincoat', subtitle: 'Splash in puddles!' },
  { id: 'snowsuit', src: 'snowsuit', title: 'Snowsuit', subtitle: 'Warm in the snow!' },
  { id: 'beanie', src: 'beanie-hat', title: 'Beanie', subtitle: 'A warm hat!' },
  { id: 'sun-hat', src: 'sun-hat', title: 'Sun Hat', subtitle: 'Shade from the sun!' },
  { id: 'headband', src: 'headband-with-bow', title: 'Headband', subtitle: 'A pretty bow!' },
  { id: 'bow-tie', src: 'clip-on-bow-tie', title: 'Bow Tie', subtitle: 'So smart!' },
  { id: 'bib', src: 'bib', title: 'Bib', subtitle: 'Yum, yum, no mess!' },
  { id: 'mittens', src: 'baby-mittens', title: 'Mittens', subtitle: 'Warm little hands!' },
  { id: 'socks', src: 'baby-socks', title: 'Socks', subtitle: 'Tiny toes!' },
  { id: 'booties', src: 'booties', title: 'Booties', subtitle: 'Soft little feet!' },
  { id: 'shoes', src: 'baby-shoes', title: 'Shoes', subtitle: 'Off for a walk!' },
  { id: 'sandals', src: 'baby-sandals', title: 'Sandals', subtitle: 'Summer feet!' },
  { id: 'diaper', src: 'disposable-diaper', title: 'Diaper', subtitle: 'Clean and dry!' },
];

async function main() {
  const pages: GeneratedPage[] = [];
  const only = process.argv.includes('--only') ? process.argv[process.argv.indexOf('--only') + 1]!.split(',') : null;
  for (const p of PICS.filter((x) => !only || only.some((w) => `clothes-${x.id}`.includes(w)))) {
    const a = new Art();
    const clip = loadClipart(join(ROOT, `art/svg/baby-clothes/source/${p.src}.svg`), FIT, { dedupe: true });
    await addClipartRegions(a, clip, { minArea: 0.0015 * 1024 * 768, minCore: p.minCore ?? MIN_CORE, maxRegions: 80, target: p.target });
    pages.push({ id: `clothes-${p.id}`, title: p.title, subtitle: p.subtitle, age: '4-5', regions: a.regions, details: a.details, lines: a.lines });
  }
  writePages(pages, join(ROOT, 'art/svg/baby-clothes'), 'baby-clothes', { theme: 'Baby Clothes', generator: 'tools/baby-clothes/generate.ts' });
}

if (require.main === module) void main();
