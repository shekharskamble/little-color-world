// Trial for parents' own pages (docs/ROADMAP.md D18): photo → colouring page, with previews to judge the result.
//   npx tsx tools/photo-pages/trial.ts <out dir> <photo...> [--threshold 0.72] [--gap 0.008] [--min-line 0.005] [--edge-areas]
// Photos can be HEIC, JPEG or PNG; `sips` (macOS) turns each into an upright PNG first. For each photo it writes
// <name>.json (the page), <name>.blank.png (as the child first sees it) and <name>.debug.png (every part in its own
// colour: a part that leaked shows as one big colour spilling across lines). Nothing here ships in the app.

import { execFileSync } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { basename, extname, join, resolve } from 'node:path';

import CanvasKitInit from 'canvaskit-wasm';

import { validatePage } from '../../src/content/schema/validatePage';
import { photoToPage, type PhotoPageOptions } from '../../src/engine/photoPage/convert';
import { renderPreviews } from '../lcw/preview';

async function main(): Promise<void> {
  const args = process.argv.slice(2);
  const options: Partial<PhotoPageOptions> = {};
  const files: string[] = [];
  for (let i = 0; i < args.length; i++) {
    const a = args[i]!;
    if (a === '--threshold') options.threshold = Number(args[++i]);
    else if (a === '--gap') options.gap = Number(args[++i]);
    else if (a === '--min-line') options.minLine = Number(args[++i]);
    else if (a === '--edge-areas') options.edgeAreas = true;
    else files.push(a);
  }
  const [outDir, ...photos] = files;
  if (!outDir || photos.length === 0) throw new Error('Usage: trial.ts <out dir> <photo...> [--threshold n] [--gap n] [--min-line n]');
  mkdirSync(outDir, { recursive: true });
  const ck = await CanvasKitInit({ locateFile: (file) => require.resolve(`canvaskit-wasm/bin/${file}`) });

  for (const photo of photos) {
    const name = basename(photo, extname(photo)).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'photo';
    const png = join(outDir, `${name}.source.png`);
    // sips writes the pixels the right way up and caps the size (the converter shrinks further anyway).
    execFileSync('sips', ['-s', 'format', 'png', '-Z', '2400', resolve(photo), '--out', png], { stdio: 'ignore' });
    const image = ck.MakeImageFromEncoded(new Uint8Array(readFileSync(png)));
    if (!image) throw new Error(`Could not read ${photo}`);
    const width = image.width();
    const height = image.height();
    const pixels = image.readPixels(0, 0, {
      width,
      height,
      colorType: ck.ColorType.RGBA_8888,
      alphaType: ck.AlphaType.Unpremul,
      colorSpace: ck.ColorSpace.SRGB,
    });
    image.delete();
    if (!pixels) throw new Error(`Could not read the pixels of ${photo}`);

    const { page, stats } = photoToPage(
      { width, height, data: pixels as Uint8Array },
      { id: `my-${name}`.slice(0, 64), title: name, themeId: 'my-pages' },
      options,
    );
    const check = validatePage(page);
    const previews = await renderPreviews(page);
    writeFileSync(join(outDir, `${name}.json`), JSON.stringify(page));
    writeFileSync(join(outDir, `${name}.blank.png`), previews.blank);
    writeFileSync(join(outDir, `${name}.debug.png`), previews.debug);
    const errors = check.issues.filter((i) => i.severity === 'error');
    console.log(
      `${name}: ${stats.regions} parts (${stats.small} small, ${stats.merged} specks merged), ` +
        `${stats.width}×${stats.height} in ${stats.ms} ms, coloured ${(stats.coloured * 100).toFixed(1)}%, ` +
        (errors.length ? `${errors.length} validation errors: ${errors.slice(0, 3).map((e) => `${e.path} ${e.message}`).join('; ')}` : 'valid'),
    );
  }
}

main().catch((e: unknown) => {
  console.error(e instanceof Error ? e.message : e);
  process.exit(1);
});
