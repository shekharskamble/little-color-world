// Generates the Music pages from the owner's music clipart (traced with potrace)
// (art/svg/music/source/<source>.svg, from ~/Desktop/Little Color World/music/<Source_name>.svg).
//   npx tsx tools/music/generate.ts              writes art/svg/music/music-<id>.svg
//   npx tsx tools/music/generate.ts --import     also imports each page (npm run lcw -- page import)
// Converted like the Flowers pages (tools/art/clipart.ts): no background, each picture drawn big and centred.
import { join } from 'node:path';

import { addClipartRegions, Art, loadClipart } from '../art/clipart';
import { ROOT, writePages, type GeneratedPage } from '../art/layered';

const MIN_CORE = Number(process.env.MIN_CORE ?? 1500);
/** Big and centred: a little margin inside the 1024×768 page. */
const FIT = { footY: 0, centerY: 384, height: 690, maxWidth: 930 };

/** `id` makes the page id `music-<id>`; `src` is the source file name. `minCore` lowers the size at which solid
 * black is opened up. `target` is the line thickness lines are thinned to. */
type Pic = { id: string; src: string; title: string; subtitle: string; minCore?: number; target?: number };

const PICS: Pic[] = [
  { id: 'piano', src: 'grand-piano-silhouette', title: 'Piano', subtitle: 'Plink, plonk, play!' },
  { id: 'keyboard', src: 'piano-keyboard', title: 'Keyboard', subtitle: 'Black keys and white keys!' },
  { id: 'drum', src: 'snare-drum-with-crossed-drumsticks', title: 'Drum', subtitle: 'Boom, boom, bang!' },
  { id: 'xylophone', src: 'xylophone-with-mallets', title: 'Xylophone', subtitle: 'Ding, ding, ding!' },
  { id: 'tambourine', src: 'tambourine', title: 'Tambourine', subtitle: 'Shake, shake, jingle!' },
  { id: 'maracas', src: 'maracas-pair', title: 'Maracas', subtitle: 'Shake them up!' },
  { id: 'trumpet', src: 'trumpet', title: 'Trumpet', subtitle: 'Toot, toot!' },
  { id: 'saxophone', src: 'saxophone', title: 'Saxophone', subtitle: 'A jazzy tune!' },
  { id: 'harmonica', src: 'harmonica', title: 'Harmonica', subtitle: 'Blow a happy song!' },
  { id: 'lyre', src: 'lyre', title: 'Lyre', subtitle: 'Strum the strings!' },
  { id: 'hand-bell', src: 'hand-bell', title: 'Bell', subtitle: 'Ring-a-ding!' },
  { id: 'microphone', src: 'handheld-microphone', title: 'Microphone', subtitle: 'Sing it loud!' },
  { id: 'retro-microphone', src: 'retro-microphone-on-stand', title: 'Microphone Stand', subtitle: 'La la la!' },
  { id: 'headphones', src: 'over-ear-headphones', title: 'Headphones', subtitle: 'Listen to music!' },
  { id: 'earbuds', src: 'earbuds', title: 'Earbuds', subtitle: 'Tiny speakers for your ears!' },
  { id: 'speaker', src: 'loudspeaker', title: 'Speaker', subtitle: 'Turn it up!' },
  { id: 'radio', src: 'vintage-radio', title: 'Radio', subtitle: 'What song is playing?' },
  { id: 'record', src: 'vinyl-record', title: 'Record', subtitle: 'Round and round it goes!' },
  { id: 'turntable', src: 'turntable-platter-and-tonearm', title: 'Record Player', subtitle: 'Spin the record!' },
  { id: 'cassette', src: 'cassette-tape', title: 'Cassette', subtitle: 'A tape full of songs!' },
  { id: 'cd', src: 'compact-disc-cd', title: 'CD', subtitle: 'Shiny and round!' },
  { id: 'note', src: 'eighth-note-single', title: 'Music Note', subtitle: 'A happy little note!' },
  { id: 'two-notes', src: 'beamed-pair-of-eighth-notes', title: 'Two Notes', subtitle: 'Two notes holding hands!' },
  { id: 'treble-clef', src: 'treble-clef', title: 'Treble Clef', subtitle: 'A curly music sign!' },
  { id: 'sheet-music', src: 'sheet-music-page', title: 'Sheet Music', subtitle: 'Notes to play!' },
  { id: 'stand', src: 'music-stand', title: 'Music Stand', subtitle: 'It holds the music!' },
  { id: 'baton', src: 'conductors-baton', title: 'Baton', subtitle: 'Wave it to lead the band!' },
  { id: 'soundwave', src: 'soundwave-icon', title: 'Sound Waves', subtitle: 'Hear the sound!' },
  { id: 'mixer', src: 'mixer-fader', title: 'Mixer', subtitle: 'Slide up, slide down!' },
  { id: 'folder', src: 'music-folder-icon', title: 'Music Folder', subtitle: 'All my songs!' },
];

async function main() {
  const pages: GeneratedPage[] = [];
  const only = process.argv.includes('--only') ? process.argv[process.argv.indexOf('--only') + 1]!.split(',') : null;
  for (const p of PICS.filter((x) => !only || only.some((w) => `music-${x.id}`.includes(w)))) {
    const a = new Art();
    const clip = loadClipart(join(ROOT, `art/svg/music/source/${p.src}.svg`), FIT, { dedupe: true });
    await addClipartRegions(a, clip, { minArea: 0.0015 * 1024 * 768, minCore: p.minCore ?? MIN_CORE, maxRegions: 80, target: p.target });
    pages.push({ id: `music-${p.id}`, title: p.title, subtitle: p.subtitle, age: '4-5', regions: a.regions, details: a.details, lines: a.lines });
  }
  writePages(pages, join(ROOT, 'art/svg/music'), 'music', { theme: 'Music', generator: 'tools/music/generate.ts' });
}

if (require.main === module) void main();
