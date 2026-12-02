// Generates the School pages from the owner's school clipart (traced with potrace)
// (art/svg/school/source/<source>.svg, from ~/Desktop/Little Color World/school/<Source_name>.svg).
//   npx tsx tools/school/generate.ts              writes art/svg/school/school-<id>.svg
//   npx tsx tools/school/generate.ts --import     also imports each page (npm run lcw -- page import)
// Converted like the Flowers pages (tools/art/clipart.ts): no background, each picture drawn big and centred.
import { join } from 'node:path';

import { addClipartRegions, Art, loadClipart } from '../art/clipart';
import { ROOT, writePages, type GeneratedPage } from '../art/layered';

const MIN_CORE = Number(process.env.MIN_CORE ?? 1500);
/** Big and centred: a little margin inside the 1024×768 page. */
const FIT = { footY: 0, centerY: 384, height: 690, maxWidth: 930 };

/** `id` makes the page id `school-<id>`; `src` is the source file name. `minCore` lowers the size at which solid
 * black is opened up. `target` is the line thickness lines are thinned to. */
type Pic = { id: string; src: string; title: string; subtitle: string; minCore?: number; target?: number };

const PICS: Pic[] = [
  { id: 'backpack', src: 'backpack', title: 'Backpack', subtitle: 'Packed for school!' },
  { id: 'school-bus', src: 'school-bus', title: 'School Bus', subtitle: 'Beep beep, all aboard!' },
  { id: 'lunchbox', src: 'lunchbox', title: 'Lunchbox', subtitle: 'What is for lunch?' },
  { id: 'water-bottle', src: 'water-bottle', title: 'Water Bottle', subtitle: 'Glug, glug, glug!' },
  { id: 'pencil', src: 'pencil', title: 'Pencil', subtitle: 'Draw a line!' },
  { id: 'crayon', src: 'crayon', title: 'Crayon', subtitle: 'Color, color, color!' },
  { id: 'marker', src: 'marker', title: 'Marker', subtitle: 'Bright and bold!' },
  { id: 'pen', src: 'pen', title: 'Pen', subtitle: 'Write your name!' },
  { id: 'highlighter', src: 'highlighter', title: 'Highlighter', subtitle: 'Make it glow!' },
  { id: 'eraser', src: 'eraser', title: 'Eraser', subtitle: 'Rub it out!' },
  { id: 'sharpener', src: 'handheld-pencil-sharpener', title: 'Sharpener', subtitle: 'Make it pointy!' },
  { id: 'ruler', src: 'ruler', title: 'Ruler', subtitle: 'How long is it?' },
  { id: 'scissors', src: 'scissors', title: 'Scissors', subtitle: 'Snip, snip!' },
  { id: 'glue', src: 'glue-bottle', title: 'Glue', subtitle: 'Stick it on!' },
  { id: 'tape', src: 'tape-dispenser', title: 'Tape', subtitle: 'Sticky tape!' },
  { id: 'stapler', src: 'stapler', title: 'Stapler', subtitle: 'Click, click!' },
  { id: 'paperclip', src: 'paperclip', title: 'Paperclip', subtitle: 'Hold the papers!' },
  { id: 'paintbrush', src: 'paintbrush', title: 'Paintbrush', subtitle: 'Swish and swirl!' },
  { id: 'palette', src: 'paint-palette', title: 'Paint Palette', subtitle: 'So many colors!' },
  { id: 'notebook', src: 'spiral-notebook', title: 'Notebook', subtitle: 'Lots of pages!' },
  { id: 'binder', src: 'three-ring-binder', title: 'Binder', subtitle: 'Keep it tidy!' },
  { id: 'folder', src: 'file-folder', title: 'Folder', subtitle: 'Papers go inside!' },
  { id: 'paper', src: 'loose-sheets-of-paper', title: 'Paper', subtitle: 'Ready to draw!' },
  { id: 'sticky-notes', src: 'sticky-note-pad', title: 'Sticky Notes', subtitle: 'Stick a note!' },
  { id: 'index-card', src: 'index-card', title: 'Card', subtitle: 'Write it down!' },
  { id: 'chalkboard', src: 'chalkboard', title: 'Chalkboard', subtitle: 'Draw with chalk!' },
  { id: 'calendar', src: 'calendar', title: 'Calendar', subtitle: 'What day is it?' },
  { id: 'clock', src: 'wall-clock', title: 'Clock', subtitle: 'Tick tock!' },
  { id: 'calculator', src: 'calculator', title: 'Calculator', subtitle: '1, 2, 3!' },
  { id: 'laptop', src: 'laptop', title: 'Laptop', subtitle: 'Tap, tap, tap!' },
  { id: 'usb-stick', src: 'usb-flash-drive', title: 'Memory Stick', subtitle: 'Tiny and handy!' },
  { id: 'magnifier', src: 'magnifying-glass', title: 'Magnifying Glass', subtitle: 'Look closer!' },
  { id: 'microscope', src: 'microscope', title: 'Microscope', subtitle: 'See tiny things!' },
  { id: 'flask', src: 'lab-flask', title: 'Flask', subtitle: 'Bubble, bubble!' },
  { id: 'goggles', src: 'safety-goggles', title: 'Goggles', subtitle: 'Safety first!' },
  { id: 'compass', src: 'drawing-compass', title: 'Compass', subtitle: 'Draw a circle!' },
  { id: 'protractor', src: 'protractor', title: 'Protractor', subtitle: 'A half circle!' },
];

async function main() {
  const pages: GeneratedPage[] = [];
  const only = process.argv.includes('--only') ? process.argv[process.argv.indexOf('--only') + 1]!.split(',') : null;
  for (const p of PICS.filter((x) => !only || only.some((w) => `school-${x.id}`.includes(w)))) {
    const a = new Art();
    const clip = loadClipart(join(ROOT, `art/svg/school/source/${p.src}.svg`), FIT, { dedupe: true });
    await addClipartRegions(a, clip, { minArea: 0.0015 * 1024 * 768, minCore: p.minCore ?? MIN_CORE, maxRegions: 80, target: p.target });
    pages.push({ id: `school-${p.id}`, title: p.title, subtitle: p.subtitle, age: '4-5', regions: a.regions, details: a.details, lines: a.lines });
  }
  writePages(pages, join(ROOT, 'art/svg/school'), 'school', { theme: 'School', generator: 'tools/school/generate.ts' });
}

if (require.main === module) void main();
