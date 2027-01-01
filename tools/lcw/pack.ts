// Content packs for the CDN (docs/CONTENT_DELIVERY.md).
//   npm run lcw -- pack keygen                                   one-time: signing key into the macOS Keychain
//   npm run lcw -- pack build <packId> --version 1 --theme <id>  a whole theme (new theme if listed in content/remote.json)
//   npm run lcw -- pack build <packId> --version 2 --pages a,b   extra pages for existing themes
//     Either one also carries every Color by Number, Dot to Dot, Magic Reveal, Puzzle and Trace entry for its pages.
//   npm run lcw -- pack build <packId> --version 1 --items numbers:id,dots:id   entries for pages the app already has
//     (each listed in content/remote.json "items" so the app bundle leaves it out); combines with --theme/--pages
//   npm run lcw -- pack season <id> [--min-app 1.1.0]             a seasonal backdrop from content/seasons/<id>.json
//   npm run lcw -- pack manifest                                 writes + signs content/cdn/v1/manifest.json
//   npm run lcw -- pack manifest --dev                           signs with the throwaway test key (.lcw-dev-signing-key) for `pack serve`
//   npm run lcw -- pack serve [--port 8787]                      serves content/cdn for development builds
//   npm run lcw -- pack deploy                                   checks the signature, then deploys content/cdn to Firebase Hosting
// Built files go to content/cdn/v1/ (committed) and are never overwritten: a change is a new version.

import { closeSmallHoles } from '../../src/engine/coloring/smallHoles';
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { extname, join, normalize, relative, resolve } from 'node:path';

import { ed25519 } from '@noble/curves/ed25519';
import { sha256 } from '@noble/hashes/sha256';
import { bytesToHex, hexToBytes } from '@noble/hashes/utils';

import { Manifest, PACK_MODES, PackId, PackIndex, PackModes, type ManifestPack, type ManifestSeason, type PackFile, type PackMode } from '../../src/content/schema/pack';
import { Theme, type ColoringPage } from '../../src/content/schema/page';
import { Season } from '../../src/content/schema/season';
import { validatePage } from '../../src/content/schema/validatePage';
import { PUBLIC_KEY_HEX } from '../../src/features/content-updates/config';
import { checkModes } from '../../src/features/content-updates/modes';

const ROOT = resolve(__dirname, '../..');
const PAGES_DIR = join(ROOT, 'content/pages');
/** Published packs are kept in git: a Firebase deploy replaces the whole site with this folder. */
const OUT = join(ROOT, 'content/cdn');
const V1 = join(OUT, 'v1');
const KEYCHAIN = { service: 'little-color-world-content-signing', account: 'manifest' };
const CONFIG_FILE = 'src/features/content-updates/config.ts';

export class PackUsageError extends Error {}

type Flags = Record<string, string | boolean>;

export async function packCommand(command: string | undefined, args: string[], flags: Flags): Promise<number> {
  switch (command) {
    case 'keygen':
      return keygen(flags.force === true);
    case 'build':
      return build(args[0], flags);
    case 'season':
      return season(args[0], flags);
    case 'manifest':
      return manifest(flags.dev === true);
    case 'serve':
      return serve(Number(typeof flags.port === 'string' ? flags.port : 8787));
    case 'deploy':
      return deploy(flags['dry-run'] === true);
    default:
      throw new PackUsageError('Unknown pack command (keygen | build | season | manifest | serve | deploy)');
  }
}

/**
 * Publishes content/cdn to Firebase Hosting (project in .firebaserc, headers in firebase.json). A deploy replaces the
 * whole site in one step, so the manifest and its packs always go live together. Before deploying, everything is
 * checked the way the app checks it: the manifest must be signed with the production key built into the app, and every
 * listed file must match its size and SHA-256. A dev-signed or broken site therefore never goes live.
 */
function deploy(dryRun: boolean): number {
  const manifestPath = join(V1, 'manifest.json');
  if (!existsSync(manifestPath)) throw new PackUsageError('No manifest yet (npm run lcw -- pack manifest)');
  if (!/^[0-9a-f]{64}$/.test(PUBLIC_KEY_HEX)) {
    throw new PackUsageError(`PUBLIC_KEY_HEX in ${CONFIG_FILE} is empty: run \`npm run lcw -- pack keygen\` and paste the public key first`);
  }
  const manifestBytes = readFileSync(manifestPath);
  const sig = readFileSync(join(V1, 'manifest.json.sig'), 'utf8').trim();
  if (!/^[0-9a-f]{128}$/.test(sig) || !ed25519.verify(hexToBytes(sig), manifestBytes, hexToBytes(PUBLIC_KEY_HEX))) {
    throw new PackUsageError('manifest.json is not signed with the production key (re-run `npm run lcw -- pack manifest` without LCW_SIGNING_KEY)');
  }
  const doc = Manifest.parse(JSON.parse(manifestBytes.toString('utf8')));
  let files = 2;
  for (const p of doc.packs) {
    const indexPath = join(V1, p.path);
    const indexText = readFileSync(indexPath, 'utf8');
    checkFingerprint(indexText, p, p.path);
    const index = PackIndex.parse(JSON.parse(indexText));
    for (const f of index.pages) checkFingerprint(readFileSync(join(indexPath, '..', f.path), 'utf8'), f, `${p.id}/${f.path}`);
    files += 1 + index.pages.length;
  }
  for (const e of doc.seasons) {
    const text = readFileSync(join(V1, e.path), 'utf8');
    checkFingerprint(text, e, e.path);
    Season.parse(JSON.parse(text));
    files += 1;
  }
  const summary = [...doc.packs, ...doc.seasons].map((p) => `${p.id} v${p.version}`).join(', ') || 'no packs';
  console.log(`Checked ${files} files (${summary}); signature matches the app's production key.`);
  if (dryRun) {
    console.log('Dry run: nothing deployed.');
    return 0;
  }
  execFileSync('firebase', ['deploy', '--only', 'hosting', '--message', `Content: ${summary}`.slice(0, 250)], { cwd: ROOT, stdio: 'inherit' });
  return 0;
}

function checkFingerprint(text: string, expected: { sha256: string; bytes: number }, what: string): void {
  const actual = fingerprint(text);
  if (actual.bytes !== expected.bytes || actual.sha256 !== expected.sha256) throw new PackUsageError(`${what} does not match its checksum`);
}

function keygen(force: boolean): number {
  if (!force && readSigningKey(false)) {
    throw new PackUsageError('A signing key already exists in the Keychain. Replacing it means every installed app must update first (--force).');
  }
  const secret = ed25519.utils.randomPrivateKey();
  execFileSync('security', ['add-generic-password', '-U', '-s', KEYCHAIN.service, '-a', KEYCHAIN.account, '-w', bytesToHex(secret)]);
  console.log(`Saved the private key in the login Keychain ("${KEYCHAIN.service}").`);
  console.log(`Public key (put it in ${CONFIG_FILE} as PUBLIC_KEY_HEX):\n${bytesToHex(ed25519.getPublicKey(secret))}`);
  return 0;
}

/**
 * The throwaway key for testing on the simulator (`pack manifest --dev`, then `pack serve`). Its public half is
 * DEV_PUBLIC_KEY_HEX, which only development builds trust, and only for localhost. `pack deploy` refuses a manifest
 * signed with it. Kept out of git; a new one can be made at any time (then update DEV_PUBLIC_KEY_HEX).
 */
function readDevKey(): Uint8Array {
  const file = join(ROOT, '.lcw-dev-signing-key');
  if (!existsSync(file)) throw new PackUsageError('No .lcw-dev-signing-key (docs/CONTENT_DELIVERY.md "Testing on the simulator")');
  return hexToBytes(readFileSync(file, 'utf8').trim());
}

/** `LCW_SIGNING_KEY` (hex) overrides the Keychain, e.g. for tests. */
function readSigningKey(required = true): Uint8Array | null {
  const fromEnv = process.env.LCW_SIGNING_KEY;
  if (fromEnv) return hexToBytes(fromEnv);
  try {
    const hex = execFileSync('security', ['find-generic-password', '-s', KEYCHAIN.service, '-a', KEYCHAIN.account, '-w'], {
      stdio: ['ignore', 'pipe', 'ignore'],
    })
      .toString()
      .trim();
    return hexToBytes(hex);
  } catch {
    if (required) throw new PackUsageError('No signing key in the Keychain (run `npm run lcw -- pack keygen`)');
    return null;
  }
}

function build(packId: string | undefined, flags: Flags): number {
  if (!packId || !PackId.safeParse(packId).success) throw new PackUsageError('Pack id must be lowercase letters, digits and "-"');
  const version = Number(flags.version);
  if (!Number.isInteger(version) || version < 1) throw new PackUsageError('--version must be a whole number from 1');
  const minAppVersion = typeof flags['min-app'] === 'string' ? flags['min-app'] : '0.1.0';
  const themeId = typeof flags.theme === 'string' ? flags.theme : undefined;
  const pageIds = typeof flags.pages === 'string' ? flags.pages.split(',') : undefined;
  const itemKeys = typeof flags.items === 'string' ? flags.items.split(',') : [];
  if (themeId && pageIds) throw new PackUsageError('Give --theme <id> or --pages a,b, not both');
  if (!themeId && !pageIds && itemKeys.length === 0) throw new PackUsageError('Give --theme <id>, --pages a,b or --items mode:id,…');

  const dir = join(V1, 'packs', packId, String(version));
  if (existsSync(dir)) throw new PackUsageError(`${relative(ROOT, dir)} already exists. Published versions never change: use a new --version.`);

  const remote = JSON.parse(readFileSync(join(ROOT, 'content/remote.json'), 'utf8')) as { themes: string[]; pages: string[]; items?: string[] };
  const themes = Theme.array().parse(JSON.parse(readFileSync(join(ROOT, 'content/themes.json'), 'utf8')));
  const all = readdirSync(PAGES_DIR)
    .filter((f) => f.endsWith('.json'))
    .sort()
    .map((f) => JSON.parse(readFileSync(join(PAGES_DIR, f), 'utf8')) as { id: string; themeId: string });
  const chosen = themeId
    ? all.filter((p) => p.themeId === themeId)
    : pageIds
      ? pageIds.map((id) => all.find((p) => p.id === id) ?? missing(id))
      : [];
  if (themeId && chosen.length === 0) throw new PackUsageError(`No pages for theme ${themeId}`);

  // A theme listed in content/remote.json is not in the app bundle, so the pack brings it.
  let theme: Theme | undefined;
  if (themeId && remote.themes.includes(themeId)) {
    theme = themes.find((t) => t.id === themeId);
    if (!theme) throw new PackUsageError(`Theme ${themeId} is not in content/themes.json`);
  }
  const notRemote = chosen.filter((p) => !remote.themes.includes(p.themeId) && !remote.pages.includes(p.id));
  if (notRemote.length) {
    throw new PackUsageError(
      `These pages are also in the app bundle; add their theme or ids to content/remote.json first: ${notRemote.map((p) => p.id).join(', ')}`,
    );
  }

  const files: PackFile[] = [];
  const out: { path: string; text: string }[] = [];
  for (const raw of chosen) {
    // Apps before 1.2 reject tiny parts (their validator has no floor for them), so a pack folds them back into the
    // locked white shape they came from.
    const checked = validatePage(closeSmallHoles(raw as ColoringPage));
    if (!checked.ok) throw new PackUsageError(`${raw.id}: ${checked.issues.map((i) => i.message).join('; ')}`);
    const text = JSON.stringify(checked.page satisfies ColoringPage);
    const path = `pages/${raw.id}.json`;
    files.push({ id: raw.id, path, ...fingerprint(text) });
    out.push({ path, text });
  }
  const modes = packModes(new Set(chosen.map((p) => p.id)), itemKeys, remote.items ?? []);
  const pagesById = new Map(all.map((p) => [p.id, p]));
  const checkPage = (id: string) => {
    const r = pagesById.get(id) && validatePage(pagesById.get(id));
    return r && r.ok ? r.page : null;
  };
  // The same checks the app runs before installing. Ids used by bundled entries are taken; this pack's own are not.
  const bundledIds = Object.fromEntries(
    PACK_MODES.map((m) => [m, new Set(modeFile(m).map((i) => i.id).filter((id) => !modes[m].some((x) => x.id === id)))]),
  ) as Record<PackMode, Set<string>>;
  checkModes(modes, { page: checkPage, taken: Object.fromEntries(PACK_MODES.map((m) => [m, new Set()])) as Record<PackMode, Set<string>>, numberItemExists: (id) => bundledIds.numbers.has(id) });
  const entryCount = PACK_MODES.reduce((n, m) => n + modes[m].length, 0);
  const index: PackIndex = PackIndex.parse({
    schemaVersion: 1,
    id: packId,
    version,
    ...(theme ? { theme } : {}),
    pages: files,
    ...(entryCount ? { modes } : {}),
  });
  mkdirSync(join(dir, 'pages'), { recursive: true });
  if (entryCount) console.log(`Activities: ${PACK_MODES.filter((m) => modes[m].length).map((m) => `${m} ${modes[m].length}`).join(', ')}`);
  for (const f of out) writeFileSync(join(dir, f.path), f.text);
  writeFileSync(join(dir, 'pack.json'), JSON.stringify(index));
  // Not published to the app: build settings the manifest step reads.
  writeFileSync(join(dir, 'release.json'), JSON.stringify({ minAppVersion }));
  const total = files.reduce((n, f) => n + f.bytes, 0);
  console.log(`Built ${relative(ROOT, dir)}: ${files.length} pages, ${(total / 1024 / 1024).toFixed(1)} MB${theme ? `, new theme "${theme.title}"` : ''}`);
  console.log('Next: npm run lcw -- pack manifest');
  return 0;
}

/**
 * Publishes a seasonal backdrop (src/content/schema/season.ts) from content/seasons/<id>.json, drawn by
 * tools/seasons/draw.ts. Its `version` comes from the file: raise it there for every change, since published versions
 * never change. To switch a season off early, publish it with dates that have ended, or leave it out of the next
 * manifest (only works for seasons the app does not ship itself).
 */
function season(id: string | undefined, flags: Flags): number {
  if (!id) throw new PackUsageError('Give a season id (a file in content/seasons)');
  const source = join(ROOT, 'content/seasons', `${id}.json`);
  if (!existsSync(source)) throw new PackUsageError(`No ${relative(ROOT, source)}`);
  const parsed = Season.parse(JSON.parse(readFileSync(source, 'utf8')));
  if (parsed.id !== id) throw new PackUsageError(`${relative(ROOT, source)} holds season ${parsed.id}`);
  const minAppVersion = typeof flags['min-app'] === 'string' ? flags['min-app'] : '0.1.0';
  const dir = join(V1, 'seasons', id, String(parsed.version));
  if (existsSync(dir)) throw new PackUsageError(`${relative(ROOT, dir)} already exists. Raise "version" in tools/seasons/draw.ts and redraw.`);
  mkdirSync(dir, { recursive: true });
  writeFileSync(join(dir, 'season.json'), JSON.stringify(parsed));
  writeFileSync(join(dir, 'release.json'), JSON.stringify({ minAppVersion }));
  console.log(`Built ${relative(ROOT, dir)}: "${parsed.name}", ${parsed.dates.map((d) => `${d.from}..${d.to}`).slice(0, 3).join(', ')}${parsed.dates.length > 3 ? ', …' : ''}`);
  console.log('Next: npm run lcw -- pack manifest');
  return 0;
}

const MODE_FILES: Record<PackMode, string> = {
  numbers: 'content/numbers.json',
  dots: 'content/dots.json',
  reveal: 'content/reveal.json',
  puzzle: 'content/puzzle.json',
  trace: 'content/trace.json',
};

function modeFile(mode: PackMode): { id: string; pageId?: string; colorPageId?: string }[] {
  return JSON.parse(readFileSync(join(ROOT, MODE_FILES[mode]), 'utf8')) as { id: string; pageId?: string; colorPageId?: string }[];
}

/**
 * The activity entries a pack carries: every entry for one of its pages, plus the `--items` named (`<mode>:<id>`),
 * which must be listed in content/remote.json "items" so the app bundle leaves them out.
 */
function packModes(pageIds: ReadonlySet<string>, itemKeys: readonly string[], remoteItems: readonly string[]): PackModes {
  const wanted = new Set(itemKeys);
  for (const key of itemKeys) {
    const [mode, id] = key.split(':');
    if (!mode || !id || !(PACK_MODES as readonly string[]).includes(mode)) throw new PackUsageError(`--items: "${key}" is not <mode>:<id> (modes: ${PACK_MODES.join(', ')})`);
    if (!remoteItems.includes(key)) throw new PackUsageError(`${key} would also be in the app bundle; add it to content/remote.json "items" first`);
    if (!modeFile(mode as PackMode).some((i) => i.id === id)) throw new PackUsageError(`No ${mode} entry ${id} in ${MODE_FILES[mode as PackMode]}`);
  }
  return PackModes.parse(
    Object.fromEntries(
      PACK_MODES.map((m) => [m, modeFile(m).filter((i) => pageIds.has(i.pageId ?? i.colorPageId ?? '') || wanted.has(`${m}:${i.id}`))]),
    ),
  );
}

function missing(id: string): never {
  throw new PackUsageError(`No page ${id} in content/pages`);
}

function fingerprint(text: string): { sha256: string; bytes: number } {
  const bytes = Buffer.from(text, 'utf8');
  return { sha256: bytesToHex(sha256(bytes)), bytes: bytes.length };
}

/** Lists the newest built version of every pack, then writes and signs the manifest. */
function manifest(dev = false): number {
  const packsDir = join(V1, 'packs');
  const seasonsDir = join(V1, 'seasons');
  if (!existsSync(packsDir) && !existsSync(seasonsDir)) throw new PackUsageError('Nothing built yet (npm run lcw -- pack build …)');
  const packs: ManifestPack[] = [];
  for (const id of existsSync(packsDir) ? readdirSync(packsDir).sort() : []) {
    const versions = readdirSync(join(packsDir, id))
      .filter((v) => /^\d+$/.test(v))
      .map(Number)
      .sort((a, b) => b - a);
    const latest = versions[0];
    if (latest === undefined) continue;
    const dir = join(packsDir, id, String(latest));
    const text = readFileSync(join(dir, 'pack.json'), 'utf8');
    PackIndex.parse(JSON.parse(text));
    const { minAppVersion } = JSON.parse(readFileSync(join(dir, 'release.json'), 'utf8')) as { minAppVersion: string };
    packs.push({ id, version: latest, minAppVersion, path: `packs/${id}/${latest}/pack.json`, ...fingerprint(text) });
  }
  const seasons: ManifestSeason[] = [];
  for (const id of existsSync(seasonsDir) ? readdirSync(seasonsDir).sort() : []) {
    const latest = newestVersion(join(seasonsDir, id));
    if (latest === undefined) continue;
    const dir = join(seasonsDir, id, String(latest));
    const text = readFileSync(join(dir, 'season.json'), 'utf8');
    Season.parse(JSON.parse(text));
    const { minAppVersion } = JSON.parse(readFileSync(join(dir, 'release.json'), 'utf8')) as { minAppVersion: string };
    seasons.push({ id, version: latest, minAppVersion, path: `seasons/${id}/${latest}/season.json`, ...fingerprint(text) });
  }
  const doc: Manifest = Manifest.parse({ schemaVersion: 1, generatedAt: new Date().toISOString(), packs, seasons });
  const text = JSON.stringify(doc, null, 2);
  const signature = ed25519.sign(Buffer.from(text, 'utf8'), dev ? readDevKey() : readSigningKey()!);
  writeFileSync(join(V1, 'manifest.json'), text);
  writeFileSync(join(V1, 'manifest.json.sig'), bytesToHex(signature));
  console.log(`Signed ${relative(ROOT, join(V1, 'manifest.json'))}: ${[...packs, ...seasons.map((x) => ({ ...x, id: `season ${x.id}` }))].map((p) => `${p.id} v${p.version}`).join(', ')}`);
  console.log('Upload every pack folder first and manifest.json + manifest.json.sig last (docs/CONTENT_DELIVERY.md).');
  return 0;
}

function newestVersion(dir: string): number | undefined {
  return readdirSync(dir)
    .filter((v) => /^\d+$/.test(v))
    .map(Number)
    .sort((a, b) => b - a)[0];
}

/** Development only: serves content/cdn on localhost (the app's DEV_CONTENT_BASE_URL). */
function serve(port: number): Promise<number> {
  const types: Record<string, string> = { '.json': 'application/json', '.sig': 'text/plain' };
  return new Promise(() => {
    createServer((req, res) => {
      const path = normalize(decodeURIComponent((req.url ?? '/').split('?')[0]!)).replace(/^(\.\.[/\\])+/, '');
      const file = join(OUT, path);
      if (!file.startsWith(OUT) || !existsSync(file) || file.endsWith('release.json')) {
        res.writeHead(404).end();
        return;
      }
      const body = readFileSync(file);
      res.writeHead(200, { 'Content-Type': types[extname(file)] ?? 'application/octet-stream', 'Content-Length': body.length }).end(body);
      console.log(`${req.method} ${path} ${body.length}`);
    }).listen(port, '127.0.0.1', () => console.log(`Serving ${relative(ROOT, OUT)} at http://localhost:${port}/v1/`));
  });
}
