# Content Delivery (Remote Updates)

Status: **client, publishing CLI and hosting set up (2026-11-13).** Hosting is Firebase Hosting (ROADMAP D4). Not live yet: the production signing key must be created (below). Until it is, release builds never go online and `pack deploy` refuses to publish.

New pictures reach existing installs without an App Store update. They download by themselves when the app opens and appear **first in the theme picker with a NEW badge** (decision D7, revised 2026-11-13).

## Principles
- Remote content is **data only**: page JSON (the converted coloring pages) validated by zod and the full geometry check. Never JavaScript, shaders, or raw SVG. The SVG → page conversion stays on the Mac (docs/ARTWORK_PIPELINE.md).
- **One check per app launch while the app is open.** Never in the background, no identifiers sent, plain GETs of public files.
- A failed or tampered download never affects installed content or saved artwork. Failures are per pack; the next launch tries again.

## Owner workflow
1. Make pages as usual (a `tools/<theme>/generate.ts --import`). They land in `content/pages/`.
2. Mark them CDN-only in **`content/remote.json`**: a theme id under `themes` (whole theme, including its `themes.json` entry) or page ids under `pages` (extra pictures for a theme the app already has). `npm run lcw -- index` then leaves them out of the app bundle.
3. Build a pack. Each version is immutable:
   ```
   npm run lcw -- pack build garden --version 1 --theme garden          # new theme (listed in remote.json)
   npm run lcw -- pack build more-flowers --version 1 --pages bloom-new-1,bloom-new-2
   ```
   Optional `--min-app 1.2.0` for pages that need a newer app (e.g. a new fill type).
4. `npm run lcw -- pack manifest`: lists the newest version of every built pack and signs `manifest.json` with the Keychain key.
5. `npm run lcw -- pack deploy` (`--dry-run` to check only): verifies the signature against the app's production key and every file's size and SHA-256, then runs `firebase deploy --only hosting`. A Firebase deploy switches the whole site at once, so the manifest and its packs always go live together.
6. Commit `content/cdn/`. **It is the published site**: a deploy replaces everything on Firebase with this folder, so a pack missing from it would disappear for new installs.

**Testing on the simulator:** `npm run lcw -- pack manifest --dev` signs the list with the throwaway test key (`.lcw-dev-signing-key`, git-ignored; its public half is `DEV_PUBLIC_KEY_HEX`), and `npm run lcw -- pack serve` serves `content/cdn` at `http://localhost:8787/v1/`, which **development builds** read instead of the real host. Relaunch the app to run its check. Rebuild the manifest with the Keychain key before deploying (`pack deploy` refuses a test-signed one). The old test key was lost and replaced on 2026-12-09; if the file is missing, make a new pair and update `DEV_PUBLIC_KEY_HEX`. To try the real host without going live: `firebase hosting:channel:deploy <name> --expires 1h` (a throwaway preview URL).

One-time setup: `npm run lcw -- pack keygen` stores the private key in the login Keychain (`little-color-world-content-signing`) and prints the public key to paste into `PUBLIC_KEY_HEX` in `src/features/content-updates/config.ts`. Keep a backup of the Keychain item: losing it means a new key can only reach users through an app update.

## Hosting
**Firebase Hosting**, project `littlecolorworld-content`, site `https://littlecolorworld-content.web.app` (owner decision 2026-11-13). It serves plain files only: the app contains no Firebase SDK. Config: `firebase.json` (public folder `content/cdn`, cache headers) and `.firebaserc`.

- Cache: `manifest.json` and its signature 5 minutes; everything under `packs/` one year, immutable (verified 2026-11-13 on a preview channel, along with byte-for-byte checksums of all files).
- Free (Spark) plan: about 10 GB stored and **about 360 MB of downloads per day**. A new install downloads every published pack, so this covers only a few dozen new families a day once there are several packs. When the quota runs out the site stops answering until the next day; apps just try again next launch. Move to Blaze (pay as you go, about $0.15/GB) with a budget alert as installs grow, and fold older packs into the app bundle at each app update (installed copies retire themselves).
- The host is built into every app. Moving to a custom domain later needs an app update, so decide before release.

```
/v1/manifest.json                                    short cache TTL
/v1/manifest.json.sig                                hex Ed25519 signature over manifest.json's bytes
/v1/packs/<packId>/<version>/pack.json               immutable, long cache TTL
/v1/packs/<packId>/<version>/pages/<pageId>.json
```
(`release.json` beside `pack.json` holds build settings for the manifest step; firebase.json leaves it out of the site.)

## Formats (`src/content/schema/pack.ts`)
- **Manifest**: `{ schemaVersion: 1, generatedAt, packs: [{ id, version, minAppVersion, path, sha256, bytes }] }`.
- **pack.json**: `{ schemaVersion: 1, id, version, theme?, pages: [{ id, path, sha256, bytes }], modes? }`. `theme` (a full themes.json entry) is present only when the pack brings a new theme. Page paths are relative to pack.json. `pages` may be empty when `modes` has entries.
- **modes** (added 2026-12-08): `{ numbers, dots, reveal, puzzle, trace }`, each a list of that activity's entries exactly as in `content/numbers.json` and the rest, pointing at a page in the pack or one the app already has. Builds from before then ignore it.

**Tiny parts in packs (2027-01-01):** apps before 1.2 reject `tiny-N` parts (their validator has no floor for them), so
`pack build` folds them back into the locked white `small-hole` (`closeSmallHoles`, src/engine/coloring/smallHoles.ts).
Drop that step once nearly everyone has 1.2 or later.

## Client (`src/features/content-updates/`)
| Rule | Value |
|---|---|
| Scheme / host | `https://littlecolorworld-content.web.app/v1/` only (development builds: `http://localhost:8787/v1/`); redirects off the host are refused |
| Paths | lowercase segments only, no `..` (zod) and resolved URLs must stay under the content root |
| Sizes | manifest 256 KB, pack.json 1 MB (it holds the activity entries), page 2 MB, pack 50 MB, season 512 KB |
| Timeout | 15 s per request |
| Authenticity | Ed25519 signature over the manifest bytes, public key embedded (`@noble/curves`) |
| Integrity | SHA-256 + exact size of pack.json (from the manifest) and of every page (from pack.json) (`@noble/hashes`) |
| Validation | zod for every JSON, then `validatePage` (full geometry check) for every page; the file's page id must match |
| Ids | a pack never reuses a theme or page id the app already has (bundled or another pack); every page's theme must exist |
| Activity entries | each passes its activity's own check against its page (`validateNumberItem`, `validateDotsItem`, `validateRevealItem`, `validateTrace`), the same ones `npm test` runs on bundled entries; a Dot to Dot entry's Color by Number picture must exist; ids may not reuse one the app or another pack has (`modes.ts`) |
| Compatibility | packs whose `minAppVersion` is above the app version are skipped |

## Install (`packStore.ts`, `updater.ts`)
```
1. download + verify everything in memory
2. write to documentDirectory/content/packs/<packId>/.staging-<version>/, then rename to <version>/
3. SQLite transaction: installed_content row, plus new_page rows for pictures this device did not have
4. remove the previous version's folder (upgrade), tell the registry, preload the new pages
```
- At launch, packs are read back from disk into the registry before the catalog shows. A pack that is unreadable, or that now clashes with bundled content (an app update shipped the same pictures), is dropped; leftover staging and orphan folders are deleted.
- Only the newest version of a pack is kept. An upgrade that drops a picture removes it; saved artwork of that picture stays in the database but its page no longer opens. Avoid dropping pictures from a published pack.

## Pictures for the other activities (owner 2026-12-08)
- **Make the entries as usual:** `lcw number pick/add`, `lcw dots add`, `lcw trace add`, or edit content/reveal.json / puzzle.json. They live in the same files as the bundled ones.
- **New pages:** `pack build --theme` or `--pages` carries every entry for those pages automatically (their pages are CDN-only, so the app bundle already leaves their entries out).
- **More activities for pages the app already has:** list each entry as `"<mode>:<id>"` in content/remote.json `items` (the app bundle then leaves it out), and `pack build <packId> --version 1 --items numbers:number-x,dots:dots-x`. `--items` can be added to a `--theme`/`--pages` pack too.
- **In the app:** each activity's list merges bundled and downloaded entries (`src/content/modeList.ts`); Shadow Match and Memory Pairs follow Color by Number and Dot to Dot. Downloaded entries go first with a NEW badge until tapped (`new_item` table, keyed `<mode>:<id>`), and stay first for 14 days.

## NEW badges (`new_page` table, `newBadges.ts`)
- A theme with new pictures goes **first in the theme picker** with a NEW badge (newest arrival first) until every new picture in it has been opened (owner 2026-12-09; it used to clear when the theme opened). The Home tiles show NEW too (docs/UX.md "NEW badges").
- Inside the theme, each new picture has its own NEW badge until it is opened. Pictures that arrived in the last 14 days stay at the front, so a picture does not jump away the moment a child opens it.

## Picture moves in packs (2027-01-02)
A theme, bundled (content/themes.json) or brought by a pack (`theme`), may name the move its finished pictures make: `"motion": "swim"`, one of the names in `src/engine/motion/pictureMotion.ts`. It is a plain string, data only; the move itself is app code. A missing or unknown name plays the happy dance, and apps before 1.3 drop the key (zod drops unknown keys), so a pack with it installs everywhere. New pages in an existing theme need nothing. A brand-new kind of move needs an app update; packs can name it once that is out.

## Seasons (owner 2026-12-08)
Seasonal backdrops (docs/UX.md "Seasons") ride the same signed manifest as picture packs.
- **Format:** one JSON file per season (`src/content/schema/season.ts`): id, version, name, date windows, sky and hill colours, meadow parts to keep, art (SVG path data in its own viewBox, pinned to a screen edge), an optional effect and title drawing. Data only: path data is limited to path commands and must parse; colours are `#RRGGBB`; an unknown effect fails the schema, so older apps skip seasons they cannot draw.
- **Manifest:** `seasons: [{ id, version, minAppVersion, path, sha256, bytes }]`, each file at `seasons/<id>/<version>/season.json` (max 512 KB). Builds from before 2026-12-08 ignore the key.
- **Client** (`seasons.ts`, `seasonFiles.ts`): during the launch check, before packs. New or changed seasons are downloaded, checked (size, SHA-256, schema, id and version) and saved as `documentDirectory/content/seasons/<id>.json`. A season the manifest no longer lists is deleted. A failed download keeps the copy already saved. At launch the saved files are read back; one that no longer parses is deleted.
- **Built in:** Christmas, Chinese New Year and Halloween ship in the app (`content/seasons/`), so they work offline and without the CDN. A downloaded season replaces a built-in one with the same id only when its version is higher.
- **Owner workflow:** draw or change a season in `tools/seasons/draw.ts` (raise its `version`), `npx tsx tools/seasons/draw.ts`, then `npm run lcw -- pack season <id>`, `pack manifest`, `pack deploy`. New seasons can use only the effects the installed app knows (snow, lanterns, sparkles, bats).
- **Switching off early:** a downloaded-only season: leave it out of the manifest (delete its folder under `content/cdn/v1/seasons/` before `pack manifest`). A built-in season: publish a higher version whose dates have ended.
