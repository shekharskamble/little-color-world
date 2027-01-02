# Progress Log

Newest first. Each entry records what changed, how it was verified, and what is next.

## 2026-10-17: Phase 0 + Phase 1 (first dinosaur page)

**Decisions received:** D1 latest Expo (SDK 58) · D3 Apple Developer Program enrolled · D7 New Pictures *not* parent-gated. Others use the defaults in ROADMAP.md.

**Built**
- Expo SDK 58 app (RN 0.88, React 19.3, TS 6.0 strict + `noUncheckedIndexedAccess`), Expo Router under `src/app`, ESLint (expo flat config + a rule keeping `src/engine` platform-free), Jest 30 via jest-expo.
- app.json: landscape, iPad-only, `requireFullScreen`, no permissions, `ITSAppUsesNonExemptEncryption: false`. Bundle id `app.littlecolorworld.ios` is a **placeholder** (D9).
- Engine (pure TS): SVG path parser (full grammar incl. arcs) + flattening, point-in-shape (nonzero/even-odd), edge distance, view transform; hit testing (topmost-first, locked regions pass taps through, outline tolerance); undo/redo reducer (limit 100, undoable reset, no-op detection, redo cleared on new action); debounced serialized autosaver.
- Content: zod schema (page, region, outline, theme; solid fills only), geometry validator, hand-authored `dino-stegosaurus-01` (16 regions, 1 locked eye), bundled registry.
- Persistence: migration runner (`PRAGMA user_version`, one transaction per migration, refuses newer DBs), `artwork` + `preferences` tables, artwork repository (upsert, corrupt-row fallback).
- UI: tokens, IconButton, BigCard, Screen; Home → Themes → Page Selection (live Skia thumbnails showing saved progress) → Coloring. Coloring screen: Back, Undo, Redo, Start over (hold-to-confirm sheet), 14-color palette + eraser, tap-to-fill on a Skia canvas, light haptic. Autosave 1.5 s after the last edit plus flush on blur, background and unmount. Restore on reopen, with taps disabled until restore completes.
- Placeholders, clearly labelled "Coming soon · Phase N": Trace, Draw, My Creations, Stickers, Parents Area, New Pictures.

**Verified**
- `npm run typecheck` ✅ · `npm run lint` ✅ (0 problems) · `npm test` ✅ **53/53** across 7 suites: path parsing, polygon tests, hit testing on the real dinosaur coordinates (incl. draw order, locked pass-through, screen→page mapping, tolerance), history (incl. 60 consecutive undos/redos and the 100 cap), validation, autosave timing, and SQLite migrations + save/restore against a real SQLite engine.
- `expo-doctor` 20/20 ✅.
- iPad (10th gen) simulator in Expo Go: app bundles and Home renders (screenshot checked).
- Offline previews of the dinosaur rendered with CanvasKit (debug + colored): fills meet outlines with no seams, the outline stays on top, the locked eye keeps its color.

**Not yet verified (needs a human or a dev build)**
- Tapping on the coloring canvas, undo/redo/reset buttons, and kill/relaunch restore *in the running app*. I can't send taps to the simulator (macOS blocks scripted input without Accessibility permission), and deep links reload Expo Go to Home. The logic underneath is unit-tested; the on-device wiring is not.
- Landscape lock on a device: config and runtime lock are in place (see the 2026-10-17 entry), but rotation has not been checked on a dev build or real iPad.
- Real-iPad performance.

**Known limitations / interim choices**
- Emoji glyphs stand in for illustrated icons. They are temporary and will be replaced in Phase 3/7.
- Undo history is not persisted across restarts (D8 default).
- No fill animation or sound yet (Phase 2).
- Parental gate not built yet. Parents Area has no adult content so far; the gate lands with it.

**Manual test script (run on the simulator or an iPad)**
1. Home → 🎨 → 🦕 → dinosaur. Tap sky, body, a plate, a leg: each fills with the selected color. Tap the eye: the head fills.
2. Tap on a thick black line next to a region: the nearby region fills (the outline is never covered).
3. Choose 🧽 and tap a filled region: it returns to white.
4. ↩️ several times, then ↪️. Undo a few times, then fill something new: ↪️ becomes disabled.
5. 🗑️: a quick tap on ✓ does nothing; hold ✓ for 1.5 s to clear. ↩️ brings the picture back.
6. Color something, wait 2 s, swipe the app away, relaunch: the colors are restored, and the page card thumbnail shows them.

**Next:** run the manual script. Free disk space, then make a development build to verify landscape and on-device behavior. Then Phase 2 (gradients, patterns, textures).

## 2026-10-17: Planning (no code yet)

**Environment inspected** (MacBook Pro M1 Pro, 16 GB, macOS 26.3)
| Tool | Found | Status |
|---|---|---|
| Node | 24.14.0 (nvm), npm 11.9.0, yarn 1.22.19 | ✅ |
| Xcode | 26.2, iOS simulators 17.5 / 18.1 / 18.3 / 26.2, iPad sims including iPad (10th gen) and iPad mini 6 | ✅ |
| CocoaPods | 1.15.2 on system Ruby 2.6.10 | ⚠️ works for now; may need an upgrade if the SDK 58 prebuild complains |
| Watchman | missing | ⚠️ recommended: `brew install watchman` |
| Git | 2.50.1, identity configured | ✅ |
| GitHub CLI | missing | optional |
| EAS CLI | missing | optional (local builds via `npx expo run:ios` are free) |
| Java / Android SDK | Java 19, Android SDK present | n/a until Android phase (RN needs JDK 17) |
| **Disk** | **13 GB free of 460 GB (98% used)** | ❌ **blocker**: iOS native builds need ~20–30 GB headroom |

Reclaimable caches (not touched): Xcode DerivedData 26 GB, iOS DeviceSupport 23 GB, CoreSimulator 15 GB, ~/.gradle 12 GB, Android SDK 21 GB.

**Package compatibility checked against npm:** Expo SDK 58 (latest 58.0.14, released 2026-09-29) bundles RN 0.88.0, React 19.3.0, Skia 2.14.0, Reanimated 4.7.1, Worklets 0.13.0, RNGH ~3.3.0, expo-sqlite ~58.0.13, expo-file-system ~58.0.9, expo-router ~58.0.20.

**Created:** git repo + CLAUDE.md, README.md, docs/* (product, architecture, UX, roadmap, artwork pipeline, content delivery, this log).

**Verified:** documentation only. There is no code to test yet.

**Next:** await approval of the plan and the open decisions in ROADMAP.md, then Milestone 0.1.

## 2026-10-17: Strict landscape lock

**Changed:** `app.json` now sets `UISupportedInterfaceOrientations` and `UISupportedInterfaceOrientations~ipad` to LandscapeLeft/Right only, and adds the `expo-screen-orientation` plugin with `initialOrientation: LANDSCAPE`. `src/app/_layout.tsx` calls `ScreenOrientation.lockAsync(LANDSCAPE)` on mount. New dependency `expo-screen-orientation` (installed with `npx expo install`): it enforces the lock at runtime, which also covers Expo Go, where the app.json orientation is ignored.

**Verified:** `npx expo config --type introspect` shows only landscape orientations for iPhone and iPad, plus `EXDefaultScreenOrientationMask = Landscape`. typecheck, lint, and tests pass (53/53). `npm run doctor` failed: `expo-doctor` is not installed locally.

**Not verified:** rotating a real device or dev build. Expo Go on iPad may refuse the runtime lock, because Expo Go allows multitasking.

**Next:** run `npx expo prebuild` (or `run:ios`) so the generated `ios/` picks up the plugin, then rotate the iPad simulator to confirm.

## 2026-10-17: Toy Box UX (Home and Coloring)

**Changed:** Chose the Toy Box direction from three mockups (docs/UX.md, "Visual direction"). New `ToyButton` (face plus lip), `Icon` with vector paths in `src/ui/icons.ts` (drawn with Skia, no new dependency), and `shade()` for deriving lips from tints. `IconButton` now takes an `icon` name instead of an emoji glyph. Home: wordmark with logo mark, a big Color tile showing the first bundled page, a 2×2 activity grid, a pink New Pictures button, and a low-contrast Parents pill. Coloring: toy-style back, undo, redo and start-over buttons, the canvas on a lipped white card, a 2-column palette of 64 pt swatches (12 colors, down from 14 so the rail fits), and an eraser tile. ResetSheet uses vector ✕/✓ icons. Theme and page cards use the lipped `BigCard`.

**Verified:** typecheck, lint, tests 55/55 (new `shade.test.ts`). iPad (10th gen) simulator in Expo Go: Home and Coloring screenshots checked, the app shows in landscape, and saved fills restore on the Coloring screen.

**Not verified:** press animations and taps (no scripted input on the simulator), and real-device performance with one Skia canvas per icon.

**Deliberately not added:** the fill-type rail (Phase 2) and the ★ done button (Phase 4 celebrations). Neither has behavior yet, so neither is shown.

**Next:** restyle the theme and page pickers and the Coming Soon screens, and replace the remaining emoji with vector icons.


## 2026-10-29: Sunny Meadow theme and catalog

**Changed:** The app-wide look is now "Sunny Meadow" (docs/UX.md). `Screen` draws a new vector `SunnyBackdrop` (sky gradient, smiling sun, clouds, hills, bushes, flowers) behind every screen. The Coloring screen uses the quieter `sky` variant. New `CatalogCard` (white card, thick accent border, name pill) and `RainbowTitle`. The theme picker is now a 3×2 catalog: Animals, Vehicles, Dinosaurs, Unicorns, Princesses, Sea Animals (`content/themes.json`, where `color` is now the card accent). The page picker uses the same cards without pills. Home's hero picture now comes from the first theme that has a page. `BigCard` has no remaining users.

**Background image:** I searched for a free, commercially licensed image. The best CC0 match, OpenGameArt "meadow background" by bart, is a realistic blue-sky field with ragged white edges, so I drew the scene as Skia vectors instead. We own it, it stays sharp at any resolution, and it adds no asset or dependency.

**Stubbed (visible):** 5 of the 6 themes have no pages yet. Their catalog cards show an empty image slot, and opening one shows an empty card with "New pictures are coming soon". Real content and cover artwork arrive in Phase 3.

**Verified:** typecheck, lint, tests 55/55.

**Next:** theme cover artwork, a chunkier display font (e.g. an OFL-licensed rounded font through expo-font) if `ui-rounded` heavy is not playful enough, and restyling the Coming Soon screens with the catalog card.

## 2026-10-29: Home simplified to one action

**Changed:** Home now shows only a large centered `RainbowTitle` ("Little Color World", new `big` size) and one green `ToyButton` reading "Let's Color" with a palette icon, which opens the catalog (`/themes`). The activity grid, hero tile, New Pictures and the Parents pill are removed from Home. Their routes and Coming Soon screens remain and can be linked again as each mode is built.

**Note:** the Parents Area currently has no entry point. It has to come back (behind the parental gate) before release, because sound settings and the gate live there.

**Verified:** typecheck, lint, tests 55/55.

## 2026-10-29: Denser Sunny Meadow backdrop

**Changed:** `SunnyBackdrop` adds birds, three bees with dotted flight trails, two butterflies, two round trees and two pines, a third (far) hill, grass tufts, and four more flowers, including a new blue one. Clouds are now opaque, which removes the seams where puffs overlapped. New `scenery.*` tokens cover these. Trees stand in the foreground band so catalog cards never hide them.

**Verified:** typecheck, lint, tests 55/55. iPad Pro 13" simulator screenshots of Home and the catalog. Metro's file watcher kept serving stale modules (watchman is not installed), so each check needed `npx expo start --port 8082 --clear`.

**Next (optional):** gentle idle motion (bees bobbing, butterflies flapping) through Reanimated, respecting Reduce Motion.

## 2026-10-29: Backdrop simplified

**Changed:** The owner rejected the denser backdrop as cluttered. `SunnyBackdrop` is now just the sky gradient, the sun, clouds, the pink doodle, and two plain hills. Removed: trees, bushes, flowers, grass, bees, butterflies, birds, the far hill, and their `scenery.*` tokens.

**Verified:** typecheck, lint, tests 55/55. iPad Pro 13" simulator screenshots of Home and the catalog.

## 2026-10-29: Backdrop, final balance

**Changed:** At the owner's request, edge framing is back in `SunnyBackdrop`, kept sparse: a corner bush with a flower on each side, a round tree and a pine on each side (mirrored and placed clear of the bushes so they read), two bees with dotted trails, two butterflies, and two pairs of birds. The center stays open.

**Verified:** typecheck, lint, tests 55/55. iPad Pro 13" simulator screenshots of Home and the catalog: nothing is covered by the cards, and the composition is symmetric.

## 2026-10-29: Backdrop, simple with corner bushes (final)

**Changed:** The owner still disliked the framed scene. `SunnyBackdrop` is now the sky, sun, clouds, pink doodle, two hills, and one bush in each bottom corner. Removed: trees, pines, flowers, bees, butterflies, birds, and their tokens and components.

**Verified:** typecheck, lint, tests 55/55. iPad Pro 13" simulator screenshots of Home and the catalog.

## 2026-10-29: Backdrop critters

**Changed:** `SunnyBackdrop` adds only critters to the simple scene: two pairs of birds, one bee above each corner bush, and two butterflies. No trees or flowers.

**Verified:** typecheck, lint, tests 55/55. iPad Pro 13" simulator screenshots of Home and the catalog.

## 2026-10-29: Paged catalog with arrows

**Changed:** The catalog is now a horizontal paged scroller (`src/features/catalog/CatalogPager.tsx`), with 6 cards (3×2) per page and orange ◀ ▶ arrow buttons. The arrows dim at either end. Pure helpers `chunk` and `clampPage` live in `src/features/catalog/paging.ts`, with tests. New `next` icon. The route `src/app/themes/index.tsx` now only lays out the header and the pager.

**Verified:** typecheck, lint, tests 60/60 (5 new). On the iPad Pro 13" simulator, with 4 temporary test themes added to `themes.json` (since restored): page 1 shows 6 cards with ◀ dimmed. Tapping ▶ moves to page 2 (4 cards, grid kept, ▶ dimmed). Tapping ◀ returns to page 1.

**Not verified:** swipe gestures (page sync on swipe relies on `onMomentumScrollEnd`). They need a manual check on device.

## 2026-10-29: Catalog heading

**Changed:** Removed the "Let's Color!" rainbow title from the catalog. The subtitle is now 34 pt (was 22) and vertically centered with the back button. `RainbowTitle` now takes an optional `title` and a `subtitleFontSize`. The right-hand pair of birds moved right so it clears the longer subtitle.

**Verified:** typecheck, lint, tests 60/60. iPad Pro 13" simulator screenshot of the catalog.

## 2026-10-29: Artwork pipeline v1 (Inkscape → page JSON)

**Changed:** New CLI `npm run lcw` in `tools/lcw/` with these commands: `page import`, `page validate`, `page preview`, `page export-svg`, `index`. Inkscape layer convention: `regions` (labelled closed shapes; their strokes become outline), `details` (locked, pre-colored), `outline` (strokes only), and any other layer is ignored (for reference images). Template: `art/templates/coloring-page-template.svg`. The app's page list is now generated (`src/content/bundledPages.ts`, imported by `registry.ts`). The dinosaur's editable source is at `art/svg/dinosaurs/dino-stegosaurus-01.svg`. Provenance log: `art/PROVENANCE.md`. Jest now also runs `tools/**` tests. `art/previews/` is gitignored.

**New dev dependencies:** `tsx` (runs the TypeScript CLI, as planned in ARTWORK_PIPELINE.md), plus `@xmldom/xmldom` 0.8.15 (SVG parsing) and `canvaskit-wasm` 0.41.0 (PNG previews), pinned to the versions already installed through Expo and Skia. All three are dev-only and do not ship in the app.

**Verified:** typecheck, lint, tests 78/78 (18 new: transform parsing, shape conversion, layer rules, naming errors, merging, details, rejected elements, and a dinosaur export→import round trip with equal region ids and areas). Manual end to end: imported the template as a temporary page (0 issues) and inspected both previews. Renaming a region on re-import was blocked. Re-importing unchanged input reported "No changes". `page validate` passed for all pages. The temporary page was then removed.

**Not built yet:** automatic regionization of outline-only art, the HTML review sheet, and a coverage check for gaps (the debug preview shows gaps visually).

**Next:** draw the first real page per theme, starting with Animals.

## 2026-10-29: First Animals page (elephant) and hidden-stroke trimming

**Changed:** New page `animal-elephant-01` ("Friendly Elephant", Animals), drawn as an Inkscape-convention SVG (`art/svg/animals/animal-elephant-01.svg`) and imported with `npm run lcw`. It has 12 fillable regions (sky, ground, sun, cloud, two ears, two inner ears, body, two feet, and head+trunk as one region) and 6 locked details (eyes, eye shines, cheeks). Outline-layer extras: trunk wrinkles, smile, toes, sun rays, grass. It is now the Animals catalog cover. Importer fix: region and detail strokes are trimmed where later shapes cover them (`tools/lcw/visibleStroke.ts`). Without this, outlines of shapes behind others showed through, because outlines render above all fills.

**Verified:** typecheck, lint, all tests (5 new trimming tests). Import reports 0 errors and 0 warnings, and both previews were inspected. On the iPad Pro 13" simulator: the Animals card shows the elephant, the page opens, tapping the head fills head and trunk as one region, and undo works (the test fill was undone).

## 2026-10-30: Vehicles scene page (road)

**Changed:** New page `vehicle-road-01` ("Road Trip", Vehicles) from the owner's Affinity Designer drawing `art/svg/vehicles/background.svg`. That file is not in the importer's format: no layers or labels, an embedded 10946×10271 PNG through `<use>` (rejected), and a 11811 viewBox. So it was converted into `art/svg/vehicles/vehicle-road-01.svg`, an Inkscape-convention file with the original 17 thick strokes wrapped in a scale transform. The 6 road dashes are on the outline layer. The other 11 shapes are named regions. A full-page `sky` region is added behind them. The left cloud was closed (a 1.5 px gap). The right bird and the small puff were enlarged about their centres, because at the original size they were below the 0.4% minimum region area for ages 2–3. The page has 12 regions, 0 details, and a 7.5 KB JSON. It shows second in the Vehicles theme; the car stays the cover. The original `background.svg` (2.5 MB, mostly the embedded PNG) is kept as the source drawing.

**Verified:** import and `page validate` report 0 errors and 0 warnings. Both previews were inspected: every shape fills, with no gaps. Typecheck, lint, and tests 88/88 pass. Not yet checked on the simulator.

**Next:** decide what the circles and square represent (currently named `circle-left`, `circle-right`, `square`). They could get vehicle-scene details, for example wheels or a house.

## 2026-10-31: Vehicles page (four ovals)

**Changed:** New page `vehicle-ovals-01` ("Ovals", Vehicles) from the owner's Affinity export `art/svg/vehicles/ovals.svg`. Its outlines are filled black bands (expanded strokes), with the hidden parts of the back ovals cut away. The importer only accepts stroked outlines, so `art/svg/vehicles/vehicle-ovals-01.svg` rebuilds each oval from its band's outer edge. Where an oval goes behind another, the gap is closed with a straight line between two points on the front oval's edge, so the front oval's fill hides it. The ovals are painted back to front (top-left, top-right, middle, bottom), and the importer trims the outlines that end up hidden. The stroke is 10 on the 1024×768 page, the same as the other pages. A full-page `background` region was added. There are 5 regions and the JSON is about 20 KB, mostly the trimmed outlines, which are stored as polylines.

**Verified:** import and `page validate` report 0 errors and 0 warnings. Both previews were inspected and match the original drawing, including the overlaps. Typecheck, lint, and tests pass. Not yet checked on the simulator.

**Converter note:** Affinity exports outlines as filled bands unless the stroke is kept as a stroke. Exporting with strokes intact, as in `background.svg`, makes conversion simpler.

## 2026-10-31: Vehicles page (six rectangles)

**Changed:** New page `vehicle-rectangles-01` ("Rectangles", Vehicles) from the owner's Affinity export `art/svg/vehicles/rectangles.svg`. That file has six stroked rectangles and no layers or names. `art/svg/vehicles/vehicle-rectangles-01.svg` keeps the same rectangles in the same paint order, scaled to 1024×768 with a stroke of 10, and names them by position. A full-page `background` region was added. There are 7 regions. The small gap enclosed by the middle and lower rectangles is part of the background, as in the original.

**Verified:** import and `page validate` report 0 errors and 0 warnings. The debug preview was compared with a render of the original. Typecheck, lint, and tests pass. Not yet checked on the simulator.

## 2026-10-31: Shapes theme (30 pages) and page titles on the Coloring screen

**Changed:**
- **New theme:** Shapes (`content/themes.json`, accent `#2BA89C`, order 0, so it is first in the catalog). It has 30 pages that build up step by step:
  - 01–14: one big shape each, with a friendly face (locked eyes and a smile line): circle, square, triangle, rectangle, oval, star, heart, diamond, half circle, crescent, pentagon, hexagon, octagon, trapezoid.
  - 15–18: pairs (circle and square, triangle and rectangle, star and heart, oval and diamond).
  - 19–24: simple pictures made of 2–4 kinds of shape (house, ice cream, snowman, fish, pine tree, boat).
  - 25–30: busier pictures for ages 4–5 (car, rocket, night sky, honeycomb with a bee, robot, and a Shape Parade review page with all 14 shapes).
- **Age bands:** pages 1–24 are 2–3 and pages 25–30 are 4–5. Every page has a full-page `background` region. Picture region ids name their shape (`roof-triangle`, `wheel-left-circle`).
- **Generator:** the pages are generated by `tools/shapes/generate.ts` (`--import` imports them) into `art/svg/shapes/`.
- **Page subtitle:** new optional `subtitle` on pages (schema, importer and `--subtitle` flag, kept on re-import). Single shapes describe the shape ("3 sides, 3 corners"). Pictures list their shapes.
- **Coloring screen:** shows the page title and subtitle centered in the top bar (`RainbowTitle`, which now shrinks to fit on one line).
- **Page selection grid:** now scrolls, because 30 pages do not fit in the fixed grid.

**Verified:**
- All 30 pages import with 0 errors and 0 warnings. `page validate` passes for 38/38 pages.
- Typecheck and lint pass. Tests pass 121/121, including a new subtitle test and the bundled-page checks for the new pages.
- A contact sheet of all 60 previews (blank and debug) was inspected. One fix came from it: a bee stripe crossed the wing.
- On the iPad Pro 13" simulator, screenshots confirmed that:
  - the Shapes grid shows and scrolls;
  - Trapezoid and Rocket show their title and subtitle above the picture, and the longest subtitle fits.

**Not verified:** tapping to fill on the new pages in the simulator. Region fills are covered by the validator and the debug previews.

**Next:** possible audio for shape names (the subtitle is text only, which suits grown-ups). The catalog cover for Shapes is the circle page until theme artwork exists.

## 2026-10-31: Shapes theme hidden

**Changed:** The owner judged the Shapes artwork not good enough yet, so the theme is hidden from the catalog. Themes have a new optional `hidden` flag (schema default `false`), and `listThemes()` leaves hidden themes out. Shapes has `"hidden": true` in `content/themes.json`. Nothing was deleted:
- The 30 pages are still bundled and validated.
- The generator (`tools/shapes/generate.ts`) and `art/svg/shapes/` are unchanged.
- The page title and subtitle on the Coloring screen, and the scrolling page grid, stay.

**Verified:** typecheck and lint pass. Tests pass 122/122, including the new `src/content/registry.test.ts`, which checks that the hidden theme is not listed but is still found by id. `page validate` passes for 38/38 pages. A simulator screenshot shows the catalog back to the six original themes.

**Next:** rework the Shapes artwork, then remove `"hidden": true`.

## 2026-10-31: Animals page (lion)

**Changed:** New page `animal-lion-01` ("Friendly Lion", Animals) from the owner's Affinity export `art/svg/animals/lion.svg`. The body and ground in that file are open lines that stop at the mane and paws, so there was nothing to tap. The conversion (`art/svg/animals/animal-lion-01.svg`) works like this:
- The closed shapes (mane, ears, face, paws, tail tip) are regions with their own strokes.
- Every open line is kept unchanged on the outline layer: body sides, leg line, toes, tail, ground, eyes, nose, mouth, whiskers.
- New fill-only `body`, `ground` and `background` regions sit behind those lines. Their hidden edges run under the mane and through the point where the paws meet.
- Strokes are 10 and the whiskers are 8, the minimum for ages 2–3. In the original the whiskers were about a third of the main line width.
- The ears were enlarged ×1.06 and the tail tip ×1.35 to clear the 0.4% minimum area.

The page has 10 regions. It is second in Animals, so the elephant stays the cover.

**Verified:** import and `page validate` report 0 errors and 0 warnings. Both previews were inspected against a render of the original. Typecheck, lint, and tests pass. On the iPad Pro 13" simulator the lion appears in the Animals grid. Its thumbnail showed saved coloring of the mane, face, body, paws, tail tip, ground and background, each filled separately.

## 2026-10-31: 30 Animals pages built from basic shapes

**Changed:**
- **New pages:** 30 Animals pages (`animal-<name>-01`), each a friendly animal made of circles, ovals, rounded triangles and rectangles, half circles and bumpy "scallop" shapes:
  - cat, dog, bunny, bear, pig, cow, sheep, chick, duck, owl;
  - mouse, panda, fox, frog, monkey, penguin, koala, hippo, tiger, giraffe;
  - zebra, turtle, snail, ladybug, bee, butterfly, caterpillar, hedgehog, horse, bird.
- **Style:** matches the hand-drawn elephant and lion: a big head, shiny locked eyes, pink cheeks, a smile, and a small scene (sun, cloud, ground; a pond for the duck and frog; a night sky for the owl). All pages are ages 2–3. The subtitle names the shapes the animal is made of.
- **Generator:** `tools/animals/generate.ts`. Shape helpers and the SVG writer were moved out of `tools/shapes/generate.ts` into `tools/art/primitives.ts` and `tools/art/layered.ts`. The regenerated Shapes SVGs are byte-identical.
- **Ground:** the ground is a fill without an outline, with a separate hilltop line, so page thumbnails show no edge lines.
- **Order:** Animals now has 32 pages, listed alphabetically by id, so the bear is the catalog cover instead of the elephant.

**Verified:**
- All 30 pages import with 0 errors and 0 warnings. `page validate` passes for 69/69 pages.
- Typecheck and lint pass. Tests pass 153/153, including the bundled-page checks.
- Contact sheets of all 30 blank previews were reviewed. The weakest designs were then redrawn:
  - horse and zebra, as front-facing sitters;
  - fox cheeks, penguin flippers, owl belly, cow spot, bird wing, ladybug and butterfly eyes, hedgehog spikes.
- iPad Pro 13" simulator: the Animals grid shows the new pages and scrolls.

**Not verified:** tapping to fill on the new pages in the simulator.

**Next:** decide whether the elephant should stay the Animals cover. That needs a page order or cover setting, because pages are currently sorted by id.

## 2026-10-31: Animals redrawn as friendly buddies in mixed poses

**Why:** the owner found the 30 shape-built animals ugly and unfriendly. Over several rounds of samples they asked for:
- animals that feel more human;
- no clothes;
- no overlapping shapes;
- no pink cheeks or other default pink;
- scenery that changes from page to page, with birds like the app background;
- mixed poses.

**Changed:**
- **Animals:** `tools/animals/generate.ts` was rewritten and all 30 Animals pages were re-imported (ids unchanged, each still version 1).
  - Standing: cat, bunny, bear, monkey, penguin, zebra.
  - Sitting: dog, sheep, panda, tiger, hedgehog, frog.
  - Lying down: pig, fox, mouse.
  - Peeking over a bush: cow, koala, horse, giraffe. Peeking out of water: hippo.
  - Natural poses: chick, duck, owl, turtle, snail, ladybug, bee, butterfly, caterpillar, bird.
  - Bodies are single smooth plush-toy outlines, and smaller parts sit inside their parent shape.
  - Subtitles are short stories ("Teddy has a balloon!").
- **Scenery:** chosen per page from the animal's name. The sun and a cloud sit on opposite sides, with birds, a different hill, and flowers or grass tufts. All of it keeps clear of the animal.
- **Importer (`tools/lcw/svgPage.ts`):**
  - Parts of one region now hide each other's outlines both ways, so a merged region has one outline and no seams. Before, the later part's outline cut through the region; that caused the "overlapping shapes" look.
  - It warns when a region's parts are traced in opposite directions, because their overlap would be an unfillable hole. A mirrored cat ear had this problem.
  - New tests cover both.
- **Renderer:** `PageArtwork` clips to the page. The generated ground is now a normal outlined shape whose edges fall off the page, so the hill line no longer runs across the animals' feet.
- **Generated SVGs** (`tools/art/layered.ts`) write every region white, as the app shows it. Re-importing the Shapes pages reported "No changes".
- **Generator options:** `--only` and `--out` (see ARTWORK_PIPELINE.md).

**Verified:**
- All 30 pages import with 0 errors. The only warning was "region ids removed", expected while replacing the never-shipped pages.
- Contact sheets of all 30, rendered through the real importer and previewer, were reviewed. The weakest designs were fixed: fox, duck, penguin, hedgehog, pig, bird and owl, plus the small-area warnings.
- Re-importing the hand-drawn pages after the importer change gave "No changes". The dinosaur changed only because it had never been re-imported since export; that change was reverted.
- `page validate` passes for 69/69 pages. Typecheck and lint pass. Tests pass 155/155.
- iPad Pro 13" simulator: the Animals grid shows the new pages, and the Fox page renders with its title and subtitle. The Happy Car still renders correctly with clipping.

**Not verified:** tapping to fill on the new pages in the simulator.

**Next:** the owner's verdict on the 30. The five hand-drawn pages with pink cheeks (elephant, car, dolphin, unicorn, dinosaur) are untouched until the owner decides.

## 2026-10-31: No more peeking pose

**Changed:** The owner found the animals hiding behind a bush unattractive. The peeking pose was removed from `tools/animals/generate.ts`:
- cow, koala and horse now sit;
- the giraffe stands, with its neck tucked between its shoulders;
- the hippo lies down for a nap.

The five pages were re-imported (still version 1), and their subtitles were updated to match.

**Verified:** the importer previews of the five were reviewed. `page validate` passes for 69/69 pages. Tests pass 155/155, and lint passes.

**Open:** the owner also said the lion "and similar animals" look bad; which pages they mean is still to be confirmed.

## 2026-10-31: Animals in the kawaii figurine style (32 pages)

**Why:** the owner shared a reference sheet of kawaii animal busts and asked for animals like those. They approved samples in that style, asked for the animals to be bigger, and asked to keep the scenery.

**Changed:**
- **Generator:** `tools/animals/generate.ts` was rewritten. 32 Animals pages are now generated, including a new lion and elephant that replace the two hand-drawn pages; their sources are kept in `art/svg/animals/original/`.
- **Look:**
  - The mammals and birds are figurines with dot eyes, a small nose, a "w" smile and their own ears and markings.
  - Insects, the snail and the turtle keep their own shapes with the same faces.
  - Each animal is drawn 1.02–1.16× bigger about its feet (less for tall ears) through a transform. Its lines scale with it, so its outlines are slightly bolder than the scenery's.
- **Scenery:** clouds are now pushed clear of the animal's full reach, including big ears.
- **Inner-ear lines** sit inside the visible part of each ear, so no line crosses a head.
- **Writer:** `tools/art/layered.ts` lines can carry a transform.

**Verified:**
- All 32 import with 0 errors. The only warning was "region ids removed", expected while replacing never-shipped pages and the two hand-drawn ones.
- Contact sheets of all 32, rendered through the importer and previewer, were reviewed and fixed: clouds over ears, crossing inner-ear lines, the pig's ears, the elephant's face, and flowers near tails.
- `page validate` passes for 69/69 pages. Typecheck and lint pass. Tests pass 155/155.
- iPad Pro 13" simulator: the Animals grid shows the new pages. The new lion page opened with a child's saved coloring of the old lion still applied to the parts that share names (mane, body, ground, sky), so filling works on it.

**Next:** the owner's verdict on the full set. Order is alphabetical by id, so the bear is the cover.

## 2026-10-31: Brush tool, brush thickness and 24 colours on coloring pages

**Changed (owner request; settles open decision D6):**
- **Brush.** A paint bucket / brush switch tops the palette. With the brush, a one-finger drag paints a smooth stroke, and a tap makes a dot.
  - Each stroke stays inside the part where it started. It is clipped to that part's visible area, so it never covers a part drawn above it, such as an eye or a tummy patch. Outlines stay on top.
  - A second finger cancels the stroke.
  - Thickness: small, medium (default) or big, as three dots in the chosen colour, shown while the brush is on.
- **Colours:** 24 solid colours instead of 12, three to a row at the 64 pt toddler size, in a scrolling grid. The white swatch has an edge.
- **Engine** (`src/engine/coloring/history.ts`): `Stroke` and `Artwork` types, plus `stroke` and `erase` commands. Erasing a part clears its fill and its strokes, and undo restores them in their original order. Start over clears both and is undoable. Unit tests went from 26 to 34 for the coloring engine.
- **Saving:** artwork is saved as `{v:2, fills, strokes}`, and v1 rows (fills only) still load. Two new persistence tests. Theme-grid thumbnails show brush strokes.
- **Rendering:** `useSkiaPage().visibleArea` (Skia path difference, computed on first use per region) and `src/render/strokePath.ts` (smooth path through the midpoints, cached per stroke).
- **Icons:** `bucket` and `brush`.

**Verified:**
- Typecheck and lint pass. Tests pass 165/165.
- iPad Pro 13" simulator:
  - The palette shows the tool switch, 24 colours and the eraser. In brush mode it shows the three thickness dots in the chosen colour.
  - A test painting with three deliberately messy strokes was inserted into the simulator database and the page opened. A zigzag started on the cat's head was cut off at the head's edge, a stroke on the body stopped at the tummy, and a wave in the sky only showed around the cat. The test row was then deleted.
  - The owner's own saved painting was untouched. It had already been re-saved in the new v2 format by the running app.

**Not verified:** finger drawing itself. There is no touch injection on this simulator setup, so dragging, dots, cancel with a second finger, and drawing performance need a manual check on a device or simulator.

**Next:** a freehand stroke eraser if wanted (the region eraser covers strokes for now). Long strokes are saved inline in SQLite; ARCHITECTURE.md's 64 KB file threshold for stroke data is not implemented yet.

## 2026-10-31: Pictures fill their cards (no white frame)

**Changed:** The owner saw a white border and margin around every picture. It came from layout, not from the SVGs:
- **Coloring screen:** the canvas had 12 pt of padding, and the card's shape differed from the page's 4:3, so the page was letterboxed with white bands. The card is now sized to the page's exact shape plus its lip, and the canvas has no padding (`ColoringScreen`, `ColoringCanvas`).
- **Theme grid:** page tiles had 14 pt of card padding. `CatalogCard` gained `bleed`, and `PageThumbnail` gained `fit="cover"` (new `fitCover` in `src/engine/geometry/viewTransform.ts`). The page tiles use both.

**Verified:** typecheck and lint pass. Tests pass 166/166, including a new `fitCover` test. iPad Pro 13" simulator: the Bear coloring page fills its card edge to edge, and the Animals grid tiles fill to their blue borders.

## 2026-11-01: Animals are the owner's 15 kawaii clipart animals

**Changed:**
- **Pages:** at the owner's request, all previous Animals pages were removed and replaced by 15 pages made from their "Cute Animal Faces Clipart Bundle": penguin, dog, cat, cow, owl, koala, frog, bunny, squirrel, walrus, bear, deer, panda, tiger and lion.
  - 20 pages were deleted: bee, bird, butterfly, caterpillar, chick, duck, elephant, fox, giraffe, hedgehog, hippo, horse, ladybug, monkey, mouse, pig, sheep, snail, turtle and zebra.
  - The 15 shared ids were overwritten, still at version 1.
  - The owner's own drawings are kept in `art/svg/animals/original/`, together with `lion.svg`.
  - The clipart sources are in `art/svg/animals/source/`.
- **Generator:** `tools/animals/generate.ts` was rewritten as a clipart converter (see ARTWORK_PIPELINE.md). The scenery code is unchanged, so the backgrounds look as before.
- **Parts:** each page has 3–8 fillable animal parts plus the scene. Holes below the toddler minimum stay white, for example the cat's inner ears, the frog's cheeks, the tiger's muzzle and the owl's beak.

**Verified:**
- All 15 import with 0 errors.
- Contact sheets of the blank and debug previews, rendered through the real importer, were checked against the clipart.
- `page validate` passes for 52/52 pages. Typecheck and lint pass. Tests pass 149/149; the count fell because there are fewer bundled pages to check.
- Animals JSON totals 864 KB (about 57 KB per page).
- iPad Pro 13" simulator: the Animals grid shows the new pages, and the Squirrel page renders crisply. Existing saved colorings with matching part names (sky, ground) carried over on the bear, dog and lion.

**Open:**
- **License (blocking release):** the bundle contains no license file. The owner must confirm that its license allows use in a paid App Store app. Recorded in `art/PROVENANCE.md`.
- **Tap targets:** tapping exactly on a thick black line fills the area behind the animal, because the line is a locked detail and taps pass through it.

## 2026-11-01: Animal lines match the scenery

**Changed:** The owner found the animals' lines far heavier than the background's. The clipart's own lines measure 9–12 units on the page (median per page), close to the scenery's 10. The conversion was adding a 10-unit outline on every part and an 8-unit edge on the black art, which roughly doubled every line. Both were removed. Parts are now unoutlined and grown 2 units outward under the black line (`grow`, `TUCK` in `tools/animals/generate.ts`), so colours still meet the lines with no hairline. Curves are sampled every 2 units so the grown edges stay smooth.

**Verified:**
- All 15 pages re-import with 0 errors and 0 warnings. `page validate` passes for 52/52 pages. Typecheck and lint pass. Tests pass 149/149.
- A zoomed debug render of the tiger with every part filled shows no seam.
- iPad Pro 13" simulator: the Tiger page's lines match the sun, cloud and hill.

## 2026-11-01: Dinosaurs from owner clipart

**What changed:**
- The single hand-drawn Stegosaurus page was replaced by 25 pages made from the owner's dinosaur clipart (`tools/dinosaurs/generate.ts`), each in a jungle scene. The owner picked the jungle style (one palm tree, clouds) from three samples (volcano, jungle, lake).
- The clipart converter moved to `tools/art/clipart.ts`, shared by Animals and Dinosaurs. The Animals output is byte-identical after the move.
- The dinosaurs' heavier lines are thinned to the Animals line thickness. Solid black spots and stripes are opened up so children can colour them; eyes stay black.
- The hit-test tests now use the old stegosaurus page as a fixture (`src/engine/coloring/fixtures/`), not bundled content.
- The clipart licence for a paid app is still to be confirmed by the owner (art/PROVENANCE.md).

**Verified:**
- All 25 pages import with 0 errors and 0 warnings. `page validate` passes for 76/76 pages. Typecheck and lint pass. Tests pass 173/173.
- Debug renders show the opened stripes and spots filling with their part, with no seams.
- iPad Pro 13" simulator: the Dinosaurs catalog shows the new pages.

**Next:** owner review of the 25 pages; licence confirmation.

## 2026-11-01: Raptor: every part colourable (trial page)

**What changed:**
- New converter `addClipartRegions`: closing lines per page, one region per white area, small far limbs join their
  nearest small neighbour, opened ridges/spots become individual `small-N` regions.
- Schema: optional `Region.small`; validator allows small parts down to 0.01% of the page; importer sets it for ids
  starting with `small-`. Tests added for both.
- Only `dino-raptor-01` is re-imported (age band 4-5). The other 24 dinosaur pages are unchanged until the owner
  approves the raptor.

**Verified:** raptor imports with 0 errors, 0 warnings; 76/76 pages valid; typecheck, lint, 175/175 tests pass. Hit test
on the page: each of the 4 back ridges, the head/body, near leg, and both arms resolve to their own regions.

**Next:** owner tests the raptor on the iPad, then the same per page for the other 24.

## 2026-11-01: All dinosaurs colourable part by part

**What changed:**
- All 25 dinosaur pages use the rules approved on the raptor: closing lines per page (legs, arms, necks, frills, wing),
  every spike, plate, spot and ridge its own region, line-thick outlines, no solid black except eyes, jungle scene with
  one palm, clouds and soft bushes. Pages are age band 4-5.
- Converter fixes found along the way: eyes told apart from spots and open mouths, thin eyebrows kept as lines,
  crescent-shaped spots, a raster check against a Skia path-op glitch.
- Known limit: the pteranodon's far wing colours with its head and body (a closing line would cut past the eye).

**Verified:** all 25 import with 0 errors; 76/76 pages valid; typecheck, lint and 175/175 tests pass. Every page
reviewed in a coloured region overlay and a blank render.

**Next:** owner tests on the iPad; clipart licence still to confirm.

## 2026-11-01: Dinosaurs without bushes; egg baby removed

**What changed:** the jungle scene no longer draws bushes. The baby hatching from an egg (`dino-baby-01`) was removed at the owner's request (its source `art/svg/dinosaurs/source/11.svg` is kept). 24 dinosaur pages remain.

**Verified:** all 24 import with 0 errors; 75/75 pages valid; typecheck, lint and 174/174 tests pass.

## 2026-11-01: Plesiosaurus under the sea

**What changed:** new `sea` scene style in `tools/dinosaurs/generate.ts` (sky strip with sun and cloud, wavy sea surface, columns of bubbles kept clear of the swimmer; bubbles under 20 units are `small-` parts). The plesiosaurus uses it instead of the jungle.

**Verified:** imports with 0 errors; 75/75 pages valid; typecheck, lint and 174/174 tests pass.

## 2026-11-02: 30 vehicles

**What changed:** 30 vehicle pages from the owner's clipart (`tools/vehicles/generate.ts`), age band 4-5, every closed shape colourable. The owner picked the Happy Car road background (option A of three) with added birds and small clouds; boats are on the sea, aircraft in the sky, the submarine under the sea, trains on rails, the snowmobile in snow (no pine trees, at the owner's request) and the tractor on a farm. New `eyes: false` option in `addClipartRegions` so round windows are coloured. The four existing vehicle pages (Happy Car, Road, Ovals, Rectangles) are kept.

**Verified:** all 30 import with 0 errors and 0 warnings; 105/105 pages valid; typecheck, lint and 204/204 tests pass. Every vehicle reviewed in a coloured region overlay; no closing lines needed.

**Next:** owner review on the iPad; clipart licence to confirm.

## 2026-11-02: Old vehicle pages removed

**What changed:** removed the Road Trip, Ovals and Rectangles pages at the owner's request (`vehicle-road-01`, `vehicle-ovals-01`, `vehicle-rectangles-01`). The owner's original drawings are kept in `art/svg/vehicles/original/`. Vehicles now has Happy Car plus the 30 clipart vehicles.

## 2026-11-02: Vehicle backgrounds refined; Happy Car removed

**What changed:** at most two clouds per vehicle page (the Happy Car cloud plus one small one; two in the sky scene). The steam train (front view) now runs down a track that narrows to the horizon (`track` setting). The tricycle is in a playground with a swing set and a slide (`playground` setting). The Happy Car page (`vehicle-car-01`) was removed at the owner's request; its drawing is kept in `art/svg/vehicles/original/`. Vehicles now has the 30 clipart pages.

**Verified:** all 30 import with 0 errors; no page has more than two clouds; 101/101 pages valid; typecheck, lint and 200/200 tests pass.

## 2026-11-02: Sea Animals, 100 pages

**What changed:** 100 Sea Animals pages from the owner's clipart (`tools/sea-animals/generate.ts`, ids `sea-<name>`), age band 4-5, every closed shape colourable. Minimal backgrounds as asked: a seabed and a few bubbles for swimmers, sand only for shore animals, and none for pictures that already have scenery (or are plants, shells or boats). The existing "Happy Dolphin" page (`sea-dolphin-01`) is kept, so the new dolphins are numbered 02 to 04. One source is left out: the solid-black orca (37) does not convert cleanly; the other orca is used. Converter: new `minCore` and `maxRegions` options (other generators unchanged, defaults keep their output identical). Schema: `outline` may now be empty when a locked region (the clipart artwork) draws the lines; validation still requires one or the other, the importer checks the same, and the canvas tap tolerance handles no outline strokes.

**Verified:** all 100 import with 0 errors; `page validate` shows 0 warnings for every sea page; 201 bundled pages; typecheck, lint and 301/301 tests pass (new test: no outline strokes allowed only with locked artwork). All pages reviewed in rendered contact sheets; app-renderer previews checked for a no-background page (`sea-mermaid-04`) and its region overlay.

**Next:** owner review on the iPad; clipart licence to confirm.

## 2026-11-02: Insects replace Princesses

**What changed:**
- The Princesses catalog (which had no pages) is now **Insects** (`content/themes.json`, same purple accent, 🐞).
- There are 33 insect pages from the owner's "Cute Insect SVG" pack (`tools/insects/generate.ts`, ids `insect-<name>`, sources in `art/svg/insects/source/`), age band 4-5, with every closed shape colourable.
- As asked, there is no background: each bug is drawn big and centred on the page. The converter has a new optional `centerY` fit for this.
- The pack's 14 scenery pieces (apple, bush, cloud, 8 flowers, leaf, 2 mushrooms) are copied but not used.

**Verified:**
- All 33 pages import with 0 errors and 0 warnings, and there are 234 bundled pages.
- Typecheck and lint are clean, and 334/334 tests pass.
- All pages were reviewed in region-overlay contact sheets.

**Next:** owner review on the iPad; clipart licence to confirm.

## 2026-11-02: Unicorn pack replaces the Rainbow Unicorn

**What changed:**
- The hand-drawn `unicorn-rainbow-01` page has been removed, along with its JSON, SVG and previews.
- The Unicorns catalog now has 14 pages from the owner's "Unicorn Bundle" (`tools/unicorns/generate.ts`, ids `unicorn-01` to `unicorn-14`, sources in `art/svg/unicorns/source/`), age band 4-5, with every closed shape colourable.
- As asked, there is no background: each unicorn is drawn big and centred, the same way as Insects.
- `loadClipart` has a new opt-in `dedupe` option. Some pack files stack the same outline hundreds of times; Svg-07 is 278 KB. That made the converter hang, and leftover copies hollowed out eyes. Copies are now matched within 1.5 units and 3% of area, because many repeats start at a different point or are shifted by about 0.08.
- `unicorn-07` uses `minCore: 900`. At that value its small black hooves become colourable and the half-hidden far eye stays black.
- The owner reported that the nostrils on 01, 07 and 10 were too thick. There is a new opt-in `thinSpots` option in `addClipartRegions`: a spot too small to centre a line on is redrawn as a 5-unit ring inside its own edge, not with a full line around it. The unicorn pages use it and were regenerated fresh, all version 1.

**Verified:**
- All 14 pages import with 0 errors and 0 warnings, there are 247 bundled pages, and all 247 validate.
- Typecheck and lint are clean, and 347/347 tests pass.
- Each page was reviewed in plain and region-overlay contact sheets, with zoomed checks of the eyes and hooves on 07 and 08.

**Next:** owner review on the iPad; clipart licence to confirm.

## 2026-11-02: Catalog is a 3×3 grid with chosen covers

**What changed:**
- The theme catalog is now a 3×3 grid (`CATALOG_COLUMNS`/`CATALOG_ROWS` in `paging.ts`), with each card sized to fit three rows. The ◀ ▶ arrows are hidden for now; swiping still pages.
- There is a new optional theme field `cover`, a page id, resolved by `themeCover()` in `registry.ts`, which falls back to the first page. Covers: panda, school bus, smiling T-rex, flying unicorn (14), happy butterfly (03), clownfish.
- `PageThumbnail` has a new `zoom` prop (`zoomAbout` in `viewTransform.ts`). Catalog covers use 1.18.

**Verified:**
- Typecheck and lint are clean, and 351/351 tests pass, including new tests for `zoomAbout` and theme covers.
- I checked the screen in the iPad Pro 13" simulator: there are no arrows, covers show, and the six themes sit in two centred rows of a 3×3 grid.

**Next:** owner review of the cover choices.

## 2026-11-02: Catalog fixes, three new themes, coral removed

**What changed:**
- The ◀ ▶ arrows are back on the theme catalog.
- Covers are no longer cropped. The 1.18× zoom has been replaced with a new `PageThumbnail fit="content"`, which fits the drawing's own bounds (all regions but `background`, plus outlines) using the new pure `fitContainRect`.
- Covers: Insects is now Happy Butterfly (insect-butterfly-01), and Sea Animals is now the orca (`sea-orca`).
- There are three new themes with no pages yet: Space 🚀, Food 🍩 and Christmas 🎄. Their cards show the dashed empty slot, and the theme screen says "New pictures are coming soon". This is a stub until artwork is added.
- The three coral pages (`sea-coral-01` to `sea-coral-03`) have been removed: their JSON, generated SVGs, previews, generator entries and provenance rows. The sources are kept in `art/svg/sea-animals/source/`.
- `insect-butterfly-03`: the closed eyes are thinner. The new `spotLine` option in `addClipartRegions` sets the outline width of opened solid spots, and this page uses 5. It was re-imported fresh as version 1.

**Verified:**
- Typecheck and lint are clean, and 350/350 tests pass, including new tests for `fitContainRect` and empty-theme covers.
- 244/244 pages are valid.
- I checked the screen in the iPad Pro 13" simulator: there is a full 3×3 grid, the arrows are back, and the covers are uncropped.

**Next:** artwork for Space, Food (the owner has a "Cute Food" pack in Downloads) and Christmas.

## 2026-11-02: Space pages (61 from the pack)

**What changed:**
- The Space theme has 31 pages from the owner's "Space SVG" pack (`tools/space/generate.ts`, ids `space-01` to `space-31`, sources in `art/svg/space/source/`), age band 4-5, with every closed shape colourable.
- As with Unicorns, there is no background: each picture is drawn big and centred. The pages use `dedupe` and `thinSpots: 5`.
- The pictures are astronauts, rockets, stars, comets, the sun, the moon, planets, Earth, a fluffy monster and an alien.
- The Space cover is `space-70` (Solar System), so the Space card is no longer an empty slot.
- `registry.test.ts`: the "no cover for an empty theme" check now uses Food.
- Space-01 to Space-31 (the files the owner attached) plus a chosen subset of 30 from Space-32 to Space-120, picked for new subjects: aliens, UFOs, animal astronauts (kitty, puppy, panda, fox, penguin, frog), planet characters, solar system, galaxy, moon rainbow, telescope, satellite, space station, rover, robot, moon camping, a high five, alien rocket, star ship, astronaut friends. Left out: near-repeats of 01-31, very busy scenes (35, 69, 109, 110), the "I am astronaut" text page (118), dotted constellations (77, 78) and big solid-black areas (74, 104, 111).
- `tools/art/clipart.ts`: small regions (`small-N`) are now written with their contours wound consistently (`windConsistently`). Path operations could leave a spot's separate pieces winding opposite ways; that fills fine but cancels the signed area the validator measures, so space-54 and space-98 failed as "Region too small". The geometry is unchanged; regenerating older pages changes only the order of points in such paths.
- **Bug found, not fixed:** `addClipartRegions` counts its parts twice in the small-part budget (`maxRegions - names already added (which include the parts) - parts`), so pages with many parts get no cap. Fixing it would change the regions of existing pages the next time they are regenerated, so the rover (`space-86`) uses `maxRegions: 117` instead.
- `space-04` (Moon Jump): the dark helmet visor stays solid black, as drawn.

**Verified:**
- All 61 pages import with 0 errors and 0 warnings, and all 305 bundled pages validate.
- Typecheck and lint are clean, and 381/381 tests pass.
- Every page was reviewed in plain and region-overlay contact sheets.

**Next:** owner review on the iPad; decide whether to fix the region-budget bug (with a planned regeneration); clipart licence to confirm.

## 2026-11-02: Theme covers show the child's colouring

**What changed:**
- The Space cover is now `space-70` (Solar System).
- On the theme picker, each card's cover shows the child's unfinished colouring of that picture (`ThemeCard` in `CatalogPager.tsx`), loaded on focus with `findInProgressColoring`, the same way the page grid shows progress. A cover that hasn't been coloured stays plain.

**Verified:**
- Typecheck and lint are clean, and 411/411 tests pass.
- Not yet checked in the simulator. Manual check: colour part of the Solar System page, go back to the theme picker, and the Space card should show those colours.

**Next:** owner check on the iPad.

## 2026-11-02: Dinosaurs replaced by the Cute Dino pack

**What changed:**
- The 24 scene-based dino pages (`dino-<name>-NN`) have been removed: their JSON, generated SVGs, previews and provenance rows. Their clipart sources (`art/svg/dinosaurs/source/`, `original/`) are kept, and their generator is now `tools/dinosaurs/scenes-legacy.ts`, marked as legacy.
- The Dinosaurs theme now has 30 pages from the owner's "Cute Dino" pack, Cute Dino-01 to Cute Dino-30 (`tools/dinosaurs/generate.ts`, ids `dino-01` to `dino-30`, sources in `art/svg/dinosaurs/cute-source/`), age band 4-5, with every closed shape colourable.
- As asked, there is no background: each dinosaur is drawn big and centred, like Unicorns. This replaces the earlier rule of a jungle scene with one palm.
- The Dinosaurs cover is now `dino-02` (T-Rex).
- `tools/lcw/svgPage.test.ts`: the export round-trip now uses `dino-27` (Stegosaurus), because `dino-stegosaurus-01` is gone.
- Saved colourings of the removed pages stay in the database but no longer show.
- The pack folder has 85 files; only the 30 the owner attached were converted.

**Verified:**
- All 30 pages import with 0 errors and 0 warnings, and the bundled index has 311 pages.
- Each page was reviewed in region-overlay contact sheets.
- Typecheck and lint are clean, 417/417 tests pass, and all 311 pages validate.

**Next:** owner review on the iPad; decide on Cute Dino-31 to Cute Dino-85; clipart licence to confirm.

## 2026-11-02: 24 more Cute Dino pages (subset of 31-85)

**What changed:**
- The owner asked for a subset of Cute Dino-31 to Cute Dino-85 to be picked. 24 were added to `tools/dinosaurs/generate.ts`: 31, 32, 33, 34, 37, 38, 39, 43, 49, 57, 59, 61, 62, 63, 64, 65, 66, 67, 68, 72, 73, 77, 78, 85.
  - These are the dinosaurs, plus three dino-world pictures: Volcano (39), Dino Nest (43) and Dino Triplets (85).
  - Same conversion as 01-30: no background, big and centred.
- Left out:
  - lone props (eggs, leaves, clouds, stars, rocks, sun, footprints, grass);
  - the two busy full scenes, 55 (ROAR) and 56 (cave), which are too detailed for ages 4-5;
  - near-repeats of 01-30: 58, 60, 71 and 79.
- Sources were copied to `art/svg/dinosaurs/cute-source/`, and provenance rows were added. The clipart licence is still to be confirmed by the owner.
- Dinosaurs now has 54 pages.

**Verified:**
- All 24 pages import with 0 errors and 0 warnings, and the bundled index has 335 pages, all valid.
- All 24 were reviewed in a region-overlay contact sheet.
- Typecheck and lint are clean, and 441/441 tests pass.

**Next:** owner review on the iPad; clipart licence.

## 2026-11-02: Animals replaced by the cute animal pack (no background)

**What changed:**
- The 15 scene-based animal pages (`animal-<name>-01`) were removed, along with their JSON, generated SVGs, previews and provenance rows. Their clipart sources (`art/svg/animals/source/`, `original/`) are kept, and their generator is now `tools/animals/scenes-legacy.ts`, marked as legacy.
- The Animals theme now has the 20 pages the owner attached (MeadMor0074–0124), made by `tools/animals/generate.ts` (ids `animal-01` to `animal-20`, sources in `art/svg/animals/cute-source/`), age band 4-5.
  - Every closed shape is colourable.
  - As asked, there is no background: each animal is big and centred, like Dinosaurs.
- The Animals cover is now `animal-09` (Dancing Elephant), to match the 🐘 card.
- Saved colourings of the removed pages stay in the database but no longer show.
- The clipart licence still needs confirming by the owner.

**Verified:**
- All 20 pages import with 0 errors and 0 warnings, and the bundled index has 340 pages, all valid.
- All 20 were reviewed in a region-overlay contact sheet.
- Typecheck and lint are clean, and 446/446 tests pass.

**Next:** owner review on the iPad; clipart licence.

## 2026-11-02: Animal eyes fixed (Little Bull, Piglet in a Basket, Tortoise, Party Puppy)

**What changed:**
- On each of these four pages, the clipart converter guessed the eyes wrongly and opened one solid black eye into a colourable ring:
  - Party Puppy: the nose was bigger than an eye, so it took an eye's place.
  - Tortoise: the eye's highlight is just over a quarter of the eye.
  - Little Bull: the lidded eye has no highlight.
  - Piglet in a Basket: the two eyes were too far apart to count as a pair.
- `addClipartRegions` (`tools/art/clipart.ts`) has a new option, `eyeAt`: points in the source drawing that mark the shapes to keep solid black. It fails loudly if a point misses.
- The four pages set it in `tools/animals/generate.ts`; the puppy's nose is marked too.

**Verified:**
- Face crops of the source and the output were compared side by side: every eye is now solid with its highlight, and the puppy's nose is black again.
- All 340 pages are valid, typecheck and lint are clean, and all tests pass.

## 2026-11-02: Christmas catalog (30 kawaii Christmas pages, no background)

**What changed:**
- The Christmas theme, until now empty, has the 30 pictures the owner attached from the "400+ Kawaii Christmas" pack (files 7, 25, 31 … 315; the pack's `selected/` folder).
- `tools/christmas/generate.ts` makes them (ids `christmas-01` to `christmas-30`, sources in `art/svg/christmas/source/christmas-<pack number>.svg`), age band 4-5. They are converted like the Unicorns: every closed shape colourable, **no background**, each picture big and centred.
- Little Reindeer (05) uses `minCore: 600` so its black hooves become colourable; only eyes stay solid black.
- The Christmas cover is `christmas-11` (Christmas Tree), to match the 🎄 card.
- Provenance rows were added. The clipart licence still needs confirming by the owner.

**Verified:**
- All 30 pages import with 0 errors and 0 warnings, and the bundled index has 370 pages, all valid.
- All 30 were reviewed in region-overlay contact sheets.
- Typecheck and lint are clean, and 476/476 tests pass.

**Next:** owner review on the iPad; clipart licence.

## 2026-11-02: Christmas eyes fixed (Santa, Busy Elf, Snowman Snow Globe, Sitting Reindeer)

**What changed:**
- The converter guessed these eyes wrongly:
  - Santa and Busy Elf: the closed, smiling eyes were turned into colourable shapes.
  - Snowman Snow Globe and Sitting Reindeer: the nose was taken as an eye, so one eye was opened into a colourable ring.
- `tools/christmas/generate.ts` now passes `eyeAt` (source units) for these four pages, so every eye stays solid black. The noses are colourable again.
- Santa (`christmas-01`, version 2) lost two eye regions (`small-13`, `small-14`) and was imported with `--allow-removed`. The page was only added today.

**Verified:**
- The four region overlays were checked: all eight eyes are solid black with their highlights.
- 370/370 pages are valid, typecheck and lint are clean, and 476/476 tests pass.

## 2026-11-02: Christmas Teddy Bear replaced by Waving Bear

**What changed:**
- At the owner's request, `christmas-09` is now the Waving Bear (pack file 66, source `art/svg/christmas/source/christmas-066.svg`) instead of the Teddy Bear (pack file 72). Its eyes are pinned with `eyeAt`.
- The page id is kept, so it was imported as version 2 with `--allow-removed`. Saved colourings of the old teddy lose their fills, but the page was only added today.
- The old source `christmas-072.svg` is still in `art/svg/christmas/source/` but is no longer used.

**Verified:**
- The region overlay was checked: both eyes are solid black with highlights, and every other part is colourable.
- 370/370 pages are valid, typecheck and lint are clean, and 476/476 tests pass.

## 2026-11-02: Food catalog (50 cute food pages, no background)

**What changed:**
- The Food theme, until now empty, has the 50 pictures the owner attached from the "Cute Food Doodles" pack (`~/Downloads/CuteFood/Selected`).
- `tools/food/generate.ts` makes them (ids `food-01` to `food-50`, sources in `art/svg/food/source/food-<pack number>.svg`), age band 4-5. They are converted like Christmas: every closed shape colourable, **no background**, each food big and centred.
- The converter opened small solid eyes into rings on ten faces. Those pages pin their eyes with `eyeAt`: 01, 13, 15, 18, 19, 20, 22, 45, 49, 50.
- Gingerbread Man (45): the very thick outline made line-thinning erase the smile, buttons and icing. `Pic.target` (passed to `addClipartRegions`) is now 20 for that page.
- The Food cover is `food-03` (Big Donut), to match the 🍩 card.
- Provenance rows were added. The clipart licence still needs confirming by the owner.
- `registry.test.ts` used Food as its "theme with no pages" example. Every theme now has pages, so the test uses a made-up theme id.

**Verified:**
- All 50 pages import with 0 errors, and the bundled index has 420 pages, all valid.
- All 50 were reviewed in region-overlay contact sheets, and the fixed faces were also checked close up.
- Typecheck and lint are clean, and 526/526 tests pass.

**Next:** owner review on the iPad; clipart licence.

## 2026-11-02: Busy Elf cheek circles removed

**What changed:**
- At the owner's request, the two small cheek circles below the Busy Elf's eyes (`christmas-02`) are gone.
- A new helper, `dropRings` in `tools/art/clipart.ts`, leaves out a small ring (its outline and its hole) at a given source point, and fails loudly if the point misses.
- The Christmas generator has a `dropRings` field for each picture.
- `christmas-02` is now version 3 (imported with `--allow-removed`; the two cheek regions are gone).

**Verified:**
- A face crop shows the cheeks gone, with the eyes, lashes, nose and smile unchanged.
- 420/420 pages are valid, typecheck and lint are clean, and all tests pass.

## 2026-11-02: Five Food pages removed

**What changed:**
- At the owner's request, these pages were removed: Dumplings (`food-25`), Gingerbread Man (`food-45`), Chocolate Bar (`food-46`), Popcorn (`food-49`) and Spaghetti (`food-50`).
- For each, the entry in `tools/food/generate.ts`, the page JSON, the generated SVG, the previews and the provenance row were deleted. The page numbers are not reused.
- The source files stay in `art/svg/food/source/`.
- Dumpling Bowl (`food-39`) is kept.
- Food now has 45 pages.

**Verified:**
- No remaining references to the removed ids.
- The index has 415 pages, all valid.
- Typecheck and lint are clean, and 521/521 tests pass (the count dropped by one test per removed page).

## 2026-11-02: Patterns, rainbows, star celebrations and the camera

**What changed (owner request):**
- **Fill styles:** `FillStyle` now also has `linear` gradients and `pattern` fills (src/content/schema/fill.ts). The change is additive, so saved solid-colour art still loads.
  - Gradients are laid across each region's bounds (`gradientEnds`, src/engine/fills).
  - Patterns come from one SkSL runtime effect (src/render/patternShader.ts) with eight patterns: dots, stripes, checks, zigzag, hearts, stars, waves and grid.
  - `FillShader` paints them as children of the region `<Path>`, with no clip stacks.
- **Palette tabs** (bucket only):
  - Colours: 48 swatches, up from 24.
  - Patterns: the eight patterns, each drawn in the colour picked last. Very light colours flip to a darker shade on top.
  - Rainbows: 12 rainbows.
  - The brush always paints the plain colour. `Tool` now holds `color` (the current colour) and `choice` (what the bucket pours).
- **Celebrations:**
  - Every bucket fill pops a ring of stars at the tapped spot and gives a light haptic.
  - The fill that colours the last required part (every part except locked and `small` ones) starts a 2.6 s star shower across the whole screen and a success haptic. It never fires on load, undo or redo.
  - Reduce Motion: stars only fade.
  - Code: `Celebration.tsx` and `celebrationStars.ts` (pure); `completion.ts` in the engine.
- **Camera:** a pink camera button in the top bar.
  - Tapping it gives a white flash and a medium haptic, then shows the picture big (rendered off screen at 2×, 2048 × 1536).
  - ✕ goes back. ✓ saves to Photos through `expo-media-library` (add-only access, `photosPermission: false`), then shows a green tick, a star shower and a success haptic, and closes.
  - If access is refused, small grown-up text says where to allow it.
  - Owner decision D10: no parent gate.
- **New dependency:** `expo-media-library` (the only way to write to Photos). `app.json` configures its plugin, and `ios/` was regenerated with `expo prebuild`. Info.plist gains only `NSPhotoLibraryAddUsageDescription`.
- **Docs:** ARCHITECTURE §4, §12 and §13; UX palette, haptics and celebrations; ROADMAP Phase 2 status and D10.

**Verified:**
- Typecheck and lint are clean, and 551/551 tests pass. New tests cover:
  - fill schema parsing, including legacy solid fills and unknown pattern ids;
  - gradient ends, pattern colours and the completion rule;
  - celebration star layouts;
  - the 48 unique colours;
  - saved pattern and rainbow fills;
  - the shader compiling and rendering all eight patterns under canvaskit-wasm.
- A canvaskit contact sheet of all patterns in red, blue and light yellow was checked by eye.
- iPad Pro 13" simulator (iOS 18.1): a fresh native build launches, and the coloring screen shows the camera button, the three tabs (the Patterns tab icon is drawn by the shader on iOS) and the 48-colour grid.

**Not yet verified by hand (needs taps on the simulator or an iPad):**
- Pattern and rainbow fills on a page.
- The star pop, and the shower on finishing a page.
- The camera preview, and saving to Photos (the permission prompt, then the photo appearing in Photos).
- Haptics, which need a real iPad with a Taptic Engine.

**Next:** owner review of these on the iPad.

## 2026-11-02: Reset confirms with a tap

**What changed:**
- The ✓ in the "start over" sheet now clears the picture on a single tap. Before, it needed a 1.5 s press-and-hold, which the owner found looked broken.
- Reset is still undoable, so an accidental tap can be recovered.
- ResetSheet now uses the same green `IconButton` as the camera preview.
- UX.md is updated.

**Verified:**
- Typecheck, lint and tests are clean.
- The tap needs checking by hand on the simulator or an iPad: ⟲ → ✓ should clear the picture, and Undo should bring it back.

## 2026-11-02: Star pop on brush strokes; fewer, bigger stars

**What changed (owner feedback):**
- Brush strokes now pop stars where the finger lifts. `ColoringCanvas` passes the finger's last position to `onStroke`.
- The pop is 5 stars, down from 9. They are 44–60 pt (were 18–30), fan out 70–110 pt, and last 1 s.
- Finishing the whole picture still counts bucket fills only: brush strokes don't fill a part.

**Verified:**
- Typecheck, lint and tests are clean; the star-layout tests now check the count and size.
- The look needs checking by hand on the simulator or an iPad.

## 2026-11-02: Picture card as tall as the palette

**What changed (owner request):**
- The coloring card now fills the space beside the palette, top to bottom. Before, it took the page's exact shape and sat shorter, centred.
- The page is centred inside the white card (`fitContain`). Superseded the same day: the page now covers the card (`fitCover`), see below.
- The card's lip now matches the palette's (`size.lip`), so their bottoms line up.

**Verified:** On the iPad Pro 13" simulator, the card and palette tops and bottoms line up. Typecheck, lint and 551/551 tests pass.

## 2026-11-02: More space between swatches

**What changed (owner request):** The selected swatch's ink ring touched its neighbours. Swatch cells are now 82 pt (were 72), and the selected swatch grows 1.1× (was 1.15×), which leaves about 11 pt between the ring and the next colour. The palette panel is 30 pt wider.

**Verified:** On the iPad Pro 13" simulator, the selected red has a clear gap to orange and green. Typecheck and lint are clean.

## 2026-11-02: Page covers the card (no white bands)

**What changed (owner report):** A coloured page background left white bands above and below the page, because the palette-height card is a different shape from the page. `ColoringCanvas` now uses `fitCover`, so the page fills the card edge to edge. Only a sliver of the page's side margin is cropped. Hit testing uses the same transform. The camera snapshot still saves the whole page.

**Verified:** On the iPad Pro 13" simulator, Little Leopard with a sunset background fills the card with no bands, and the whole leopard is visible. Typecheck and lint are clean.

**Watch:** On narrower iPads (11", mini), more of each side is cropped, up to about 4 % of the page width per side. Centred clipart has more margin than that. Scenes with art that runs to the page edge should be checked there.

## 2026-11-02: Big, colourful coloring-screen icons

**What changed (owner request):**
- **Top bar:** every button is 88 pt (was 80) with its own `ToyButton` tone: back blue, camera pink, undo orange, redo purple, start over yellow. Big `IconButton`s draw the icon at 56 % of the button with 6 pt lines.
- **Multi-colour icons:** icons can now give each path its own colour, and the colour 'accent' takes the Icon's `accent` prop (src/ui/icons.ts, src/ui/Icon.tsx).
- **New icons:** `bucketColor` (blue pail pouring a drop in the chosen colour), `brushColor` (wooden brush with the tip in the chosen colour), `eraserColor` (pink and blue) and `paletteColor` (wooden palette with four paint blobs, used for the Colours tab).
- **Palette tools:** the bucket, brush and eraser buttons are 86 pt tall (were 72) with 70 pt icons.

**Verified:** On the iPad Pro 13" simulator, the top bar shows the five coloured buttons, the tools show the coloured pail, brush and eraser, and the drop and tip match the chosen colour. Typecheck and lint are clean, and 551/551 tests pass.

## 2026-11-02: "Open Settings" after Photos is refused

**What changed (owner request):**
- iOS shows the add-only Photos prompt only once, so after "Don't Allow" every save is refused without a prompt.
- The camera preview's refused message now has a small grown-up "Open Settings" button. It calls `Linking.openSettings()`, which opens this app's page in Settings.
- If iOS does not restart the app after the change, the preview re-checks the permission when the app becomes active again and brings ✓ back.
- No gate (owner choice). The button is deliberately plain so it doesn't look like a child's toy button.

**Verified:**
- Typecheck, lint and tests are clean.
- Manual check needed on the simulator or an iPad: deny the prompt, tap ✓ again, tap "Open Settings", turn on Photos, come back, and confirm ✓ saves.
- To reset the prompt on the simulator: `xcrun simctl privacy booted reset photos-add app.littlecolorworld.ios`.

## 2026-11-02: Back buttons go up a fixed level

**What changed (owner report):** Back used `router.back()`, so after opening several pictures it walked back through every one. Each back button now goes to a fixed parent with `router.dismissTo`. That pops to the parent if it is in the history, and otherwise replaces the current screen with it, so history cannot pile up:
- coloring page → that picture's theme (`/themes/[themeId]`)
- theme → theme picker (`/themes`)
- theme picker → home (`/`)
- "Coming soon" screens → home

**Verified:**
- Typecheck, lint and tests are clean.
- Manual check needed: open several pictures, then tap back from a picture. It should go to its theme, then the theme picker, then home.

## 2026-11-02: Rubbing eraser for brush paint

**What changed (owner request):**
- With the eraser, **dragging** now rubs out brush paint under the finger, and only brush paint: bucket fills stay. **Tapping** a part still clears it completely, and a finger that moves less than 12 pt counts as a tap.
- **How it works:** a rub is a `Stroke` with `erase: true`, saved as a command and undoable like any stroke. `PageArtwork` draws all strokes in one layer above the fills, and eraser strokes use `blendMode="clear"`, so they remove only paint drawn before them.
- Clearing a part keeps eraser strokes, so paint rubbed out in a neighbouring part never comes back.
- A rub with no brush paint on the page is ignored.
- The saved stroke schema has an optional `erase` field, so older saves still load.

**Verified:**
- Typecheck and lint are clean, and 553/553 tests pass. New tests cover rubbing, clearing a part with eraser strokes, undo, and saving and loading eraser strokes.
- Manual check needed on an iPad: paint with the brush, drag the eraser over it, and confirm the paint goes while the fill underneath stays; Undo brings the paint back; a tap still clears the part.

## 2026-11-03: The eraser rub clears bucket colour too

**What changed (owner report: "eraser not working with bucket paint"):**
- Dragging the eraser only rubbed out brush paint, so rubbing over a bucket-filled part did nothing.
- Now every part the finger rubs over loses its bucket colour. Because bucket colour fills a whole part, the whole part goes back to its blank state, and it clears live while rubbing. Brush paint still rubs out only under the finger.
- One rub is one undo step: the `stroke` action takes `clearFills`, and the command stores the removed fills in `cleared` for undo.
- A rub over nothing coloured is ignored by the reducer.
- A tap with the eraser still clears one part.

**Verified:**
- Typecheck and lint are clean, and 555/555 tests pass. New tests cover a rub clearing crossed parts, undo and redo restoring them, and a rub over nothing not being an edit.
- Manual check needed on an iPad: fill parts with the bucket, rub the eraser across them, and confirm they clear as the finger passes; Undo brings them all back.

## 2026-11-03: New Monsters theme (40 pages)

**What changed (owner request: "create new theme Monsters and add these"):**
- New theme `monsters` ("Monsters", 👾, purple `#C46BD6`, order 10, cover `monster-08`) in `content/themes.json`.
- 40 pages `monster-01` … `monster-40` from the owner's "Cute Monsters" pack (`MonsChar001`–`MonsChar040`), converted by the new `tools/monsters/generate.ts` like the Food pages: no background, big and centred, every closed shape a part. Sources are in `art/svg/monsters/source/`.
- The pack's licence (`INFO/LICENSE.pdf`) allows commercial use in digital projects; it forbids reselling or redistributing the files as-is. Recorded in `art/PROVENANCE.md`.

**Verified:**
- All 40 pages import with 0 errors and 0 warnings; `lcw page validate` passes 455/455 pages. Typecheck and lint are clean, and 595/595 tests pass.
- I checked the preview of every page: every face keeps solid eyes, the drawings fill the page, and none has a background shape.
- Manual check needed on an iPad: open Monsters from the theme picker and colour a page or two.

## 2026-11-03: Monsters: three tall pages swapped for chunkier ones

**What changed (owner request):**
- Removed Pointy Ears (`monster-11`), Shaggy Tall (`monster-14`) and Lanky Lou (`monster-17`), with their page JSON, generated SVGs, previews, sources and provenance rows. Their numbers are not reused.
- Added three more from the same pack: Happy Blob (`monster-41`, MonsChar048), Three Eyes (`monster-42`, MonsChar054) and Curly Horns (`monster-43`, MonsChar064). The theme still has 40 pages.

**Verified:**
- The new pages import with 0 errors and 0 warnings, and their previews show solid eyes and no background. `lcw page validate` passes 455/455 pages; typecheck and lint are clean; 595/595 tests pass.
- Manual check needed on an iPad: open Monsters and confirm the three new pictures are at the end of the list.

## 2026-11-03: Theme picker order

**What changed (owner request):** Vehicles and Food now come last in the theme picker. The order is Animals, Dinosaurs, Unicorns, Insects, Sea Animals, Space, Christmas, Monsters, Vehicles, Food (`order` in `content/themes.json`).

**Verified:** typecheck and lint are clean; 595/595 tests pass. Simulator screenshot of the theme picker below.

## 2026-11-03: Dinosaurs cover is Sail Dino

**What changed (owner request):** the Dinosaurs card in the theme picker now shows Sail Dino (`dino-03`) instead of `dino-02`.

**Verified:** typecheck and lint are clean; all tests pass. Simulator screenshot of the theme picker.

## 2026-11-03: New palette: colour strip, shiny and glitter buckets, more pens

**What changed (owner request, with a reference picture: "create color palette like this and add more options like glossy, pens, bucket options and lots of colors"):**
- **Colour strip:** the swatch grid is replaced by one tall rainbow strip of 69 colours (was 48; every old name kept, 21 added), with an ink pointer beside the chosen colour. With the rainbow bucket on, the strip shows the 12 rainbow blends.
- **Tool column** of picture tiles, each with a sample of what it paints:
  - Buckets: plain, **shiny** (new `texture` fill, `glossy`), **glitter** (`texture`, `glitter`), pattern (a second tap steps to the next pattern), rainbow. The Colours, Patterns and Rainbows tabs are gone.
  - Pens: marker (the old brush), **crayon**, **glitter pen** and **spray**. A stroke saves its `pen` (left out for a marker).
  - The eraser is unchanged, at the bottom.
- New shader `src/render/textureShader.ts` (glossy, glitter, crayon); spray uses a blur. New icons: marker, crayon, glitter pen and spray can.
- Saved data stays compatible: `texture` is a new, additive fill type, and `pen` is optional. Unknown texture or pen ids from a newer version draw as plain colour or a marker.

**Verified:**
- Typecheck and lint are clean; 604/604 tests pass. New tests compile and render the texture shader (glossy is mostly the colour with a white shine, glitter has white sparkles, crayon lets paper through), check the bucket fills and pattern stepping, and round-trip textured fills and pen strokes through SQLite.
- On the iPad simulator, the new rail shows the strip, pointer, tiles and samples, and a shiny-bucket fill on Spotty Hugger shows the top-lit shade and shine.
- Manual check still needed on an iPad: glitter bucket, pattern stepping, each pen (crayon grain, glitter sparkles, soft spray), pen sizes, eraser over each pen, and the rainbow strip.

## 2026-11-03: Clearer "start over" icon

**What changed (owner report: the arrow was not visible):** the old arrowhead was a thin corner sitting on the end of the circle, so the two ran together into a blob. The icon is now a circle going round clockwise with a gap at the top right and a solid triangle arrowhead (`reset` in `src/ui/icons.ts`). The same icon is used in the start-over sheet.

**Verified:** checked in a simulator screenshot of the top bar; typecheck and lint are clean; 604/604 tests pass.
- **Follow-up (owner: "the arrow doesn't match the other arrows"):** the solid arrowhead is now an open chevron the same size and angle as undo and redo, drawn with the same rounded line. The button is now teal (new `teal` tone, white icon) instead of yellow, because a white arrow on yellow would be too faint. Checked in a simulator screenshot; typecheck and lint are clean; 604/604 tests pass.
- **Second follow-up (owner: "still not looking great"):** the circle was small and the arrowhead's inner arm crowded it. Now redo's arrowhead and straight shaft sit at the top, and the loop is a bigger circle (radius 15) carried three-quarters of the way round, so nothing overlaps. I compared five versions beside redo at real size before choosing. Checked in a simulator screenshot; typecheck and lint are clean; all tests pass.

## 2026-11-03: Camera button uses the owner's camera picture

**What changed (owner request):** the white line camera on the pink top-bar button is replaced by the owner's full-colour yellow toy-camera picture (`assets/images/camera.png`, 256 × 256 PNG with a transparent background), shown at 66 % of the button. The button still shows the white flash, haptic and photo preview.

**Licence:** the picture's source and licence were not given. It looks like stock icon art, which often requires attribution or a paid licence. **To be confirmed by the owner before release.**

**Verified:** checked in a simulator screenshot of the top bar; typecheck and lint are clean; all tests pass.

## 2026-11-03: Palette redesign: tools as toys

**What changed (owner: "the whole color palette is not looking good at all"):** the tool tiles looked like a settings list. Every tile was a beige box with a small icon and a sample dot, and the five buckets looked the same. The rail now follows the owner's reference picture more closely:
- Each tool is a big toy lying on its side and pointing left at the colour strip, with no box: paint pail, shiny paint tube, glitter shaker, pattern roller, rainbow roller, marker, crayon, glitter pen, spray can and eraser (new `src/ui/toolPaths.ts` path data, drawn by `src/ui/ToolArt.tsx`).
- Unpicked tools keep their own bright colour. The picked tool slides out towards the strip onto a soft pill and shows the chosen colour. The tube, shaker and rollers are painted with the real fill (gloss, glitter, the current pattern, the chosen rainbow).
- The colour strip has an ink outline like a crayon box. The chosen colour gets a thick white frame and the pointer.
- `FillShader` takes an optional pattern `cell`, so a roller shows several pattern shapes.
- Removed the four pen icons from the previous version. The older `bucketColor`, `brushColor`, `eraserColor` and `paletteColor` icons and `src/render/FillDot.tsx` are now unused; they are kept until the owner agrees to delete them.

**Verified:** checked in simulator screenshots, with the pattern roller and the rainbow roller picked. Typecheck and lint are clean; 615/615 tests pass, including a new test that every tool picture parses and stays on its grid. Still to check on an iPad: tapping each tool and the size dots.

## 2026-11-03: Stars in the colour or pattern the child used

**What changed (owner request):** celebration stars were always six fixed bright colours. Now each star is painted with the fill the child just used, drawn by the same shader as the page: a plain colour, the pattern (repeat 11 star units, so a few shapes show), the rainbow, gloss or glitter. Pen strokes pop stars in the pen's colour (glittery for the glitter pen). The finishing shower uses the fill that finished the picture. Very pale solid stars get an ink edge instead of white. `StarFlight.color` became `fill`; without a fill, the stars fall back to the old bright colours.

**Verified:** typecheck and lint are clean; 617/617 tests pass, with new tests that every star carries the given fill and that the fallback is still multi-coloured. I drew sample stars offline with the real star path and shaders (solid, hearts pattern, rainbow, glossy, glitter, white with ink edge), and each looked right. Not yet seen in the running app: the stars show for about 1 s after a tap, and I can't tap the simulator reliably from here.

## 2026-11-03: Palette, third version: tabs, square strip, round tool rail

**What changed (owner: "still looking bad… keep simple large paint bucket, brushes so kids can understand"; then a reference picture, "but for color selection don't keep the circle"):**
- **Four tools** in a light-blue rail of big round buttons: paint bucket, brush, crayon, eraser. They are redrawn in a sticker style (flat colours, ink outline), and the picked tool's paint shows the chosen paint. The pens tool list (marker, glitter pen, spray) and the bucket variants are gone as tools.
- **Kinds of paint are tabs** above the strip: plain, shiny, glitter, patterns, rainbows. A tool shows only the tabs it can use. Patterns are now picked directly from the strip, with no more "tap again".
- **Strip:** square bands with ink lines and small corners. The chosen band juts out with a white frame; no circle.
- **Pen sizes** sit in the rail, so they can no longer run outside the panel.
- `Tool` is now `{ tool, paint, finish, color, pattern, rainbow, size }`, with `finishFor` and `strokePen` in `swatches.ts`. Saved artwork is unchanged; spray strokes still draw, but no tool makes them any more.

**Verified:** checked in simulator screenshots with the bucket picked (five tabs) and the brush picked (two tabs and size buttons). Typecheck and lint are clean; all tests pass. `src/ui/ToolArt.tsx`, `src/ui/toolPaths.ts` (+ test) and the `paletteColor` icon are now unused, and are kept until the owner agrees to delete them.

## 2026-11-03: Owner's bucket and brush pictures in the tool rail

**What changed (owner request):** the paint bucket and brush buttons now show the owner's sticker pictures (`assets/images/tool-bucket.png`, `tool-brush.png`, 500 × 500 PNG with transparent backgrounds), at 80 pt in the 84 pt circles. Crayon and eraser keep the drawn icons. The pictures are fixed images, so the bucket's drop and the brush's paint no longer change to the chosen colour.

**Licence:** the pictures look like Icons8's sticker style. Icons8 needs a link back to them or a paid plan for use in an app. **To be confirmed by the owner before release.**

**Verified:** checked in a simulator screenshot of the rail; typecheck and lint are clean; all tests pass.
- **Follow-up:** the third tool now shows the owner's pencil sticker (`assets/images/tool-pencil.png`, same style and licence note). Its accessibility label is now "Pencil"; it still draws with the waxy crayon look. Checked in a simulator screenshot; all tests pass.
- **Follow-up:** the eraser now shows the owner's eraser sticker (`assets/images/tool-eraser.png`, same style and licence note), so all four tools match. The drawn tool icons stay only as a fallback. Checked in a simulator screenshot; all tests pass.

## 2026-11-03: Palette: shiny removed, paint buttons in the rail, strip beside the tools

**What changed (owner request):**
- Removed the shiny (`glossy`) choice. The bucket now offers plain, glitter, patterns and rainbows. Shiny fills already saved still draw (the `texture`/`glossy` fill and its shader stay).
- The paint-kind buttons moved from a row above the strip into the tool rail, under the tools (56 pt round, after a divider). Pen sizes follow them at the bottom. The rail now scrolls in case a short screen can't fit it all.
- The strip now sits right next to the rail (6 pt gap), so the panel is slimmer and the picture area wider.

**Verified:** checked in a simulator screenshot (bucket with the rainbow paint picked); typecheck and lint are clean; all tests pass.
- **Follow-up (owner: "why the border looks so bad"):** the 80 pt tool pictures were bigger than the space inside the 84 pt circles (minus the border), so the stickers' edges and the paint drop spilled over the ring and it looked broken. The pictures are now 64 pt and sit fully inside. The picked ring is drawn outside the circle (ink border plus a 3 pt outline) instead of a thicker border and a scale-up. Checked in a zoomed simulator screenshot; all tests pass.

## 2026-11-03: Brush and pencil are clearly different

**What changed (owner: "what's the difference between pencil and brush?", then "let's do it"):** they differed only by texture. Now:
- **Brush:** the big painting tool. Thick, smooth strokes in three sizes, now 18 / 32 / 54 page units (were 12 / 26 / 48), or a glitter pen with the glitter paint.
- **Pencil:** always a fine 7-unit line with a new light pencil grain (texture shader kind 3, pen id `pencil`), plain colours only. It has no size buttons.
- The tool id `crayon` became `pencil`. Strokes saved with the old `crayon` pen still draw with the waxy crayon look.

**Verified:** typecheck and lint are clean; 619/619 tests pass, with a new shader test for the pencil grain. I drew sample strokes offline with the real shader (brush small and big, pencil, old crayon), and they look clearly different. Still to check on an iPad: drawing with each tool, and that the size buttons show only for the brush.

## 2026-11-03: Colour board with shiny paint balls

**What changed (owner: "implement exactly like this… same background colour and border… a colour board"):** the square colour strip became a board copied from the owner's reference. The board is tan (`#F6CF92`) with a golden-brown border (`#D9A04A`) and a darker right and bottom edge (`#B08A58`); all three colours were sampled from the reference image. It holds one column of shiny paint balls (58 pt, darker rim, white shine). Glitter, pattern and rainbow balls are drawn with the real fill. The chosen ball grows and gets a white rim and an ink ring.

**Verified:** checked in a simulator screenshot (patterns paint picked). Typecheck and lint are clean; all tests pass.
- **Follow-up (owner: "colours are too close to each other"):** the gap between balls went from 4 to 16 pt, with a little more padding at the ends. Checked in a simulator screenshot; all tests pass.
- **Follow-up (owner: the last ball touched the board's bottom edge; "the margin should be the same as the top colour"):** the board's border, background and rounded corners were on the `ScrollView` itself. On iOS the scroll content does not make room for its own border and corners at the end, so the bottom gap was eaten. The board is now a plain `View` frame (border, background, `overflow: hidden`), with the `ScrollView` inside it, so the gap above the first ball and below the last are the same (12 pt). Typecheck and lint are clean; all tests pass. Not checked on screen: I can't scroll the simulator from here. Owner to confirm by scrolling to the last colour.

## 2026-11-03: App icon

**What changed (owner request):** the Expo starter icon is replaced. I drew four concepts (rainbow bucket, coloured monster, paint palette, brush and rainbow); the owner chose **B**, the Spotty Hugger monster (`monster-08`) coloured in on sunny rays.
- New `tools/app-icon/generate.ts` draws it from the page's own region paths with CanvasKit and writes:
  - `assets/icon.png`: 1024 × 1024 RGB with no alpha channel, as the App Store requires (the tool writes plain-RGB PNGs itself);
  - `assets/favicon.png`;
  - the Android adaptive layers: sunny-rays background, the monster on transparent sized for the round-mask safe zone, and a monochrome silhouette.
- Ran `npx expo prebuild --platform ios --no-install`, so the iOS asset catalog now holds the new icon.
- `assets/splash-icon.png` is not referenced in `app.json`, so the splash screen is just the cream background colour (unchanged).
- Provenance row added to `art/PROVENANCE.md`.

**Verified:**
- I checked the icon at full size and at home-screen size.
- I checked the Android layers in a round and a rounded-square mask.
- The icon file is RGB, 1024 × 1024. The iOS asset catalog's icon now shows the monster.
- Typecheck and lint are clean; 619/619 tests pass.

Not seen on a device yet: it needs a native rebuild (`npx expo run:ios`, or the TestFlight archive).
- `MARKETING_VERSION` in the iOS project is still 1.0, while `app.json` says 0.1.0. Set the version in Xcode before archiving (TestFlight steps).

## 2026-11-03: v1 scope decided; parental gate on "Open Settings"

**Decision (owner):** v1 ships Tap to Color only. The other activities follow in updates (D11, docs/ROADMAP.md "v1 scope", with a trimmed release checklist).

**What changed:**
- New parental gate, built to the existing docs/UX.md spec: a random multiplication (3–9 × 4–9, so every answer has two digits) with a number pad, "For grown-ups" wording and grown-up styling. A wrong answer asks a new question; Cancel closes it. The logic is pure (`src/engine/parentalGate.ts`) and the screen is `src/ui/ParentalGate.tsx`, drawn over its parent so it works inside a sheet.
- The camera sheet's "Open Settings" button (shown only when Photos access was refused) now goes through the gate before leaving the app. That was the one outbound link without a gate, which Apple's Kids Category guideline does not allow.

**Verified:** typecheck and lint are clean; 623/623 tests pass, with new tests for the question range, exact-answer check and two-digit limit. **Manual check needed**, since the gate only shows after Photos access is refused:
1. In iPad Settings → Privacy & Security → Photos → Little Color World, choose None.
2. Colour a page, tap the camera, then tap Open Settings: the gate appears.
3. A wrong answer asks a new question, Cancel closes it, and the right answer opens Settings.

## 2026-11-03: Even selection rings; eraser stays inside its part

**What changed (owner report from the real iPad):**
- **Rings looked uneven** on the colour balls and the tools. They were drawn with iOS `outline`, a thicker border and a scale-up, and the ball's border also shrank the ball. Now every round item in the panel (balls, tools, paint buttons, size buttons) sits in a `RingButton` slot 14 pt bigger than the item. The slot's own border is the ring: ink when picked, transparent otherwise, with a white gap for the balls. The ring is part of the layout, so it is always a whole circle, never clipped, and picking never moves or resizes anything. Spacing was reduced to keep the same visible gaps.
- **The eraser spilled into other parts:** a rub that crossed a line erased brush paint and cleared the bucket colour of every part it passed over. Now a rub stays in the part it started in: its stroke is clipped to that part, like brush paint, and only that part's colour is cleared. A tap still clears one part.
- Eraser rubs saved before this change are now clipped too, so paint they had erased in a neighbouring part comes back on those pictures. That is rare and harmless.

**Verified:** typecheck and lint are clean; 623/623 tests pass. A simulator screenshot shows even rings on the chosen ball, tool and paint button. **Manual check needed on the iPad:** fill two touching parts, rub the eraser from one across into the other, and confirm only the first part clears.

**Note:** the simulator had been showing a stale app with blank pictures because the dev server was not running. Start it with `npx expo start --port 8082` in a terminal.
- **Follow-up (owner: "colour selection border doesn't look smooth"):** the ring was two nested iOS rounded borders. Their edges fell between pixels, so the thickness wobbled and a thin dark fringe showed between the white gap and the ball. The picked ring is now drawn with Skia, only for the picked item: an ink circle plus, for the balls, a white circle that overlaps the ball and the ring by half a point, so no fringe can show. It covers the balls, tools, paint buttons and size buttons. Checked at 4× zoom on the simulator (smooth, even ring, clean gap); typecheck and lint are clean; all tests pass.
- **Follow-up (owner: the thickness buttons looked bigger than the paint buttons, and should show the paint):** the size buttons were `size.touchMin + 8` = 72 pt, while the paint buttons are 56 pt. They are now 56 pt too; the touch target with the ring slot is 70 pt, still above the 64 pt minimum. Each dot (14, 24 and 36 pt) is now drawn with the brush's real paint, so glitter shows as glitter, with a thin darker rim like the colour balls so a white dot still shows. Checked in a simulator screenshot (glitter picked); all tests pass.

## 2026-11-03: Coloring screen: tighter gap and bottom margin

**What changed (owner request):** on coloring pages, the gap between the picture card and the colour panel is 12 pt (was 24), and the padding under them is 8 pt (was 24). The safe area is kept, so nothing reaches the home indicator. `Screen` takes a new optional `bottomPadding`; other screens are unchanged.

**Verified:** checked in a simulator screenshot (bigger picture card, panel alongside); typecheck and lint are clean; all tests pass.

## 2026-11-03: Tool rail fits every iPad without scrolling

**What changed (owner report: on an iPad Pro 11" (3rd gen) the tool rail needed scrolling):** the rail needs up to about 760 pt at full size: four tools, plus the brush's two paints and three sizes. An 11" iPad gives it about 616 pt. Now the rail measures its height (`onLayout`) and shrinks every round button by one factor. The factor is worked out for that fullest case, so buttons keep one size whichever tool is picked. The maths is a pure function in `src/features/coloring/railFit.ts`, with a 65 % floor and full size when there is room. On the 13" nothing changes; on the 11" it is about 77 % (tool slots about 79 pt, small slots about 57 pt). The rail is still a `ScrollView`, only as a safety net for very short screens. The colour board still scrolls, since 69 colours fit on no iPad.

**Verified:** typecheck and lint are clean; 629/629 tests pass, with new fit tests for the iPad Pro 11", iPad Air and iPad 9th gen heights. Simulator check on the iPad Pro 11-inch (M4) with the brush picked (the fullest rail): all four tools, both paints and all three sizes show in a rail of about 640 pt, with about 19 pt to spare after the last size button, so there is nothing to scroll. Drags could not be simulated from the command line, so the no-scroll check is by measurement, not by swiping.

**Housekeeping:** the Mac ran out of disk space (installs and commands failed). With the owner's OK I deleted `~/Library/Developer/Xcode/DerivedData`, about 37 GB, which Xcode rebuilds automatically.

## 2026-11-03: Rail rings clear the dividers; "turn me sideways" when the iPad is upright

**What changed (owner reports from the real iPad):**
- **The picked ring touched the divider line** in the tool rail (for example the eraser over the paint buttons). Each divider now has 6 pt above and below it, about the same as the 7 pt between a ring and the next button. The fit maths (`railFit.ts`) counts the new space, so the rail still never scrolls; on the iPad Pro 11-inch (M4) simulator the brush rail (the fullest) still fits, with about 10 pt to spare.
- **The app could be opened upright on the iPad** although it is set to landscape only. The cause is iPadOS 26: Apple deprecated `UIRequiresFullScreen`, and iPadOS 26 can show landscape-only apps upright when the rotation lock is off. No setting prevents it. **Decision (owner):** when the window is upright, a full-screen "turn me sideways" picture covers the app (`src/ui/RotateHint.tsx`, docs/UX.md "Upright iPad"). It goes away when the iPad is turned back, and nothing underneath is lost.

**Verified:** typecheck and lint are clean; 629/629 tests pass. Simulator screenshots: the eraser's and brush's rings clear the dividers, and the brush rail fits. The simulator keeps the app landscape when rotated, so the hint was previewed by forcing it on temporarily (removed again). **Manual check needed on the iPad:** turn rotation lock off, hold the iPad upright, open the app: the turning-iPad picture shows; turn it sideways: the app is back where it was.

**Housekeeping:** a Prettier run reformatted four files to 80 columns (the repo has no Prettier config). `Palette.tsx` was restored from Claude Code's file history plus the three rail changes, confirmed identical in content; the others were reformatted back with width 140 and single quotes, which matches their original formatting exactly.

## 2026-11-03: Themes open quickly the first time (pictures preloaded at launch)

**What changed (owner report: the first open of a theme took a long time):**
- **Cause:** the first open of any theme fully checked the geometry of all 455 bundled pages in JavaScript, not only that theme's pages: about 1.5 s on a Mac and much longer on an iPad. Then every thumbnail turned its page's SVG paths into Skia paths on its own, and the coloring screen did it again.
- **Lighter check:** bundled pages now get only the schema check at runtime (27 ms for all of them, instead of 1,493 ms). The full geometry check still runs on every bundled page in `npm test` and at import, so a page that fails it cannot ship. Downloaded packs (Phase 5) must still get the full check.
- **Shared paths:** each page's Skia paths are built once and shared by its thumbnails and the coloring screen (`skiaPageFor`).
- **Preload:** right after launch, `src/render/preloadPages.ts` builds every page's paths in the background, in 8 ms slices so taps and animations stay smooth: theme covers first, then each theme's pages in catalog order.

**Verified:** typecheck and lint are clean; 632/632 tests pass, with new tests for the preload order, slicing and stopping. On the iPad Pro 11-inch (M4) simulator, opening Sea Animals (98 pictures) right after launch: before, the catalog was still frozen 3 s after the tap; now the pictures are showing within 0.4 s.

## 2026-11-03: App Store listing, screenshots and preview video (ASO)

**What changed (owner request: maximum visibility in a competitive space):**
- **Listing text** in docs/ASO.md, every field counted against Apple's limits: name "Little Color World: Coloring", subtitle "Toddler & Kids Painting Games", a 98-character keyword field with no repeats, promotional text, a parent-focused description, What's New, plus a Spanish (Mexico) name, subtitle and keywords (likely also searched in the U.S.). Category, age rating and privacy answers are listed.
- **10 screenshots** for the iPad 13" display (2752 × 2064, landscape, no transparency) in `store/ios/ipad-13/`: real screens from the iPad Pro 13-inch (M4) simulator, with a headline over each on the Sunny Meadow yellow and an iPad frame. Pictures were coloured by writing artwork rows into the simulator app's database, in the app's own save format, so every screen is the real app.
- **App preview video** in `store/ios/app-preview/`: 1600 × 1200, 24.3 s, H.264 at a steady 30 fps, with a silent stereo AAC track. One take of real use, ending in the star shower.
- **Scripts** in `tools/store/` to remake them (colouring plan and previews, caption compositor, video converter without ffmpeg, tap points). How to use them is in docs/ASO.md.

**Verified:** typecheck and lint are clean; 632/632 tests pass. Screenshot sizes checked (2752 × 2064, RGB). The video was checked for size, frame rate (30 fps), length and audio (2 channels, 48 kHz AAC), and still frames were viewed. Every count in the listing (425 pictures, 10 themes, 54 dinosaurs, 69 colours, 8 patterns, 12 rainbows) was checked against the content and code.

**Open:** the clipart licences must also cover marketing use; check the name is free in App Store Connect; the silent audio track encodes far below 256 kbps, so if App Store Connect rejects it, add soft music.

## 2026-11-03: Support page and privacy policy

**What changed:** App Store Connect needs a Support URL and, for a kids app, a Privacy Policy URL. Both pages are in `site/` (`index.html`, `privacy.html`, `style.css`, the app icon) in the Sunny Meadow style, with no scripts or trackers. The support page has the contact email (shekharskamble@gmail.com), a parent FAQ (saving to Photos, turning Photos access back on, autosave, undo, offline, the turn-sideways picture, supported iPads) and the promises. The privacy policy states the app collects no data, with sections on on-device pictures, add-only Photos access, no internet use, children's privacy (COPPA, GDPR), the grown-up gate, Apple and contact. Publisher: Shekhar Kamble.

**Verified:** each statement was checked against the code: the only permission is add-only Photos (`NSPhotoLibraryAddUsageDescription`), there are no network calls in `src/`, no analytics, ads or crash-reporting packages in `package.json`, and the iOS deployment target is 16.4. Both pages were rendered with Quick Look and looked right.

**Next (owner):** publish from a public repo `littlecolorworld` with GitHub Pages (steps in docs/ASO.md "Support and privacy URLs"), then paste the URLs into App Store Connect.

**Published (same day):** the owner pushed `site/` to the public repo `shekharskamble/littlecolorworld` with GitHub Pages. Checked: both URLs, the icon and the stylesheet return 200, and the live files match `site/` exactly.

## 2026-11-03: Eraser: touch a part and it goes back to white

**What changed (owner test with a 5-year-old):** the child could not tell when the eraser's tap cleared a part and when a drag rubbed out paint. The eraser now has one rule: a tap or a rub clears the whole part the finger lands on (its colour and its brush paint) when the finger lifts, and never touches the next part. It works on the pan gesture's raw touches (`ColoringCanvas.tsx`), so a still tap counts as well as a rub. One clear is one undo step; touching a blank part does nothing. The eraser no longer makes rub strokes. Rub strokes in pictures saved earlier still draw and undo as before (the history engine is unchanged).

**Verified:** typecheck and lint are clean; 632/632 tests pass. On the iPad Pro 13-inch (M4) simulator: a tap on one frill stripe cleared just that stripe; a rub from the body across the frill cleared only the body; two undos brought both back.

**Lesson:** I first restarted the dev server with `CI=1`, which turns off reloading, so two rounds of tests ran old code and pointed at the wrong cause. Noted in docs/ARCHITECTURE.md §13. The dev server is now running in watch mode, started from this session on port 8082.

## 2026-11-03: Preview video: original lullaby and a smooth catalog transition

**What changed (owner request):**
- **Music:** an original, calm music-box lullaby composed in code (`tools/store/music.py`: waltz in C major, 90 bpm, music-box melody, soft chord pad, light reverb, fade in and out; peaks at −6 dB, no clipping). Nothing to licence. The video's audio is now real stereo AAC at about 252 kbps (the silent track encoded at almost nothing, which App Store Connect might have rejected).
- **The lag after Let's Color:** investigated. JavaScript is not blocked during it (a heartbeat logger ran every 100 ms), covers draw offscreen in 5–15 ms each, and a cold GPU shader cache adds only about 0.1 s. The recording shows the fade from Home to the catalog stuck half-way until the next touch, even with no thumbnails at all; the same fade completes in under a second when the simulator is screenshotted instead. So it is a simulator recording artifact, not app work. In a fresh take, the 2 stuck seconds show the real finished catalog screen (same state), faded in over 0.3 s. `tools/store/preview.swift` gained music and still-frame options.

**Verified:** the final file is 1600 × 1200, 24.1 s, 30 fps, stereo AAC 48 kHz; still frames checked across the whole video. Typecheck clean. All temporary timing code was removed (checked with grep).

**Correction:** my first lag measurements wrongly said there was no freeze: two unreadable frame timestamps broke the sorting in my gap script. The frame-by-frame check above is what counts.

**Next (owner):** check that Let's Color → catalog looks smooth on the real iPad.

## 2026-11-13: New Flowers theme (40 pages)

**What changed (owner request: "lets add new category flowers", with the 40 SVGs attached):**
- New theme `flowers` ("Flowers", 🌷, rose `#E2609A`, order 11, last in the picker, cover `flower-20` Sunflower) in `content/themes.json`.
- 40 pages `flower-01` … `flower-40` from the owner's "Bold Flowers" pack (`~/Desktop/Little Color World/BoldflowersSVG/Flowers-01…40.svg`), converted by the new `tools/flowers/generate.ts` like the Monsters pages: no background, big and centred, every closed shape a part. Sources are in `art/svg/flowers/source/`.
- No licence file came with the pack: provenance rows say **licence for use in a paid app: to be confirmed by the owner**.

**Verified:**
- All 40 pages import with 0 errors and 0 warnings; `lcw page validate` passes 495/495 pages. Typecheck and lint are clean, and 672/672 tests pass.
- I checked previews of the trickier pages: Sunflower's seeds, the solid-black centres (Black-Eyed Susan, Gerbera) opened into colourable parts, and the small flowers on Forget-Me-Not, Snapdragon and Flower Spike are separate parts. None has a background shape. Two tiny centres (on Forget-Me-Not and Flower Spike) stay solid black, which is fine at that size.
- Manual check needed on an iPad: open Flowers from the theme picker and colour a page or two. The drawings are tall, so they fill the page height but not its width.

## 2026-11-13: New Buildings theme (35 pages)

**What changed (owner request: "now lets add building category", with 35 SVGs attached):**
- New theme `buildings` ("Buildings", 🏠, brick `#C9733F`, order 12, last in the picker, cover `building-castle`) in `content/themes.json`.
- 35 pages `building-<name>` (house, castle, barn, fire station, police station, hospital, school, library, lighthouse, log cabin, skyscraper, apartments, office, hotel, shop, shopping mall, post office, museum, theatre, stadium, train station, airport, gas station, car park, city hall, courthouse, clock tower, observatory, greenhouse, stable, water tower, watchtower, factory, warehouse, power plant) from the owner's potrace-traced clipart in `~/Desktop/Little Color World/Building SVG/`. They are converted by the new `tools/buildings/generate.ts` like the Flowers pages: no background, big and centred, every closed shape a part. Sources are in `art/svg/buildings/source/`.
- No licence file came with the files: provenance rows say **licence for use in a paid app: to be confirmed by the owner**.

**Verified:**
- All 35 pages import with 0 errors and 0 warnings; `lcw page validate` passes 530/530 pages. Typecheck and lint are clean, and 707/707 tests pass.
- I checked the previews of Castle, House, Log Cabin, Theatre, Stadium, Airport, Clock Tower, Factory and Power Plant: windows, doors, roofs, logs and marquee bulbs are separate parts, with no background shape. The power plant's steam is an open line in the drawing, so it is not colourable.
- Manual check needed on an iPad: open Buildings from the theme picker and colour a page or two.

## 2026-11-13: New pictures over the CDN, with NEW badges (Phase 5 client + publishing CLI)

**What changed (owner request: send new SVGs via a CDN without an app update; they appear first in the theme picker with a NEW badge; owner chose automatic checks, option B):**
- **Decision D7 revised:** one check per app launch while the app is open, never in the background (CLAUDE.md hard rule, PRODUCT, UX, ARCHITECTURE, ROADMAP updated). docs/CONTENT_DELIVERY.md rewritten to match what is built.
- **Client** (`src/features/content-updates/`): signed manifest (Ed25519), SHA-256 and exact size for every file, host allowlist, size caps, 15 s timeouts, zod + full `validatePage` on every page, id-collision rules, `minAppVersion`. Packs install atomically (staging folder renamed into place, then one SQLite transaction) and join the registry while the app is open. At launch, installed packs load before the catalog shows; unreadable packs, or packs that clash with bundled content, are dropped.
- **Registry** merges bundled and downloaded content and notifies screens when a pack arrives; themes listed in the new `content/remote.json` are left out of the bundle.
- **NEW badges** (migration 2: `installed_content`, `new_page`): new themes go first in the picker with a NEW sticker; new pictures go first in their theme with their own badge until opened, and stay at the front for 14 days.
- **Publishing CLI:** `npm run lcw -- pack keygen | build | manifest | serve`. `lcw index` skips CDN-only pages.
- New dependencies: `@noble/curves` 1.9.7 (Ed25519 verify) and `@noble/hashes` 1.8.0 (SHA-256), pure JS (no native module), pinned to the 1.x lines that ship CommonJS for Jest and Metro. Metro logs a harmless "not listed in exports" warning for `@noble/hashes/crypto.js`.

**Not done yet (stubs, stated openly):**
- **Hosting (ROADMAP D4) needs owner approval**; there is no upload command yet.
- **Production signing key:** `PUBLIC_KEY_HEX` is empty, so release builds never go online. The owner runs `npm run lcw -- pack keygen` (writing to the Keychain was refused to me, rightly) and pastes the printed key into `src/features/content-updates/config.ts`.
- Development builds use a throwaway dev key (`DEV_PUBLIC_KEY_HEX`) that can only sign content for `localhost`.
- The New Pictures screen is still the "Coming soon" placeholder (it is not linked from home).

**Verified:**
- Typecheck and lint are clean; 735/735 tests pass. New tests: an end-to-end updater test against a fake signed CDN with real page files (new theme, extra pages for an existing theme, bad signature, a page changed after publishing, id clashes, a page failing the geometry check, `minAppVersion`, already installed, upgrade), launch-time loading and retiring of clashing packs, URL allowlist, UTF-8 decoding, the repository's badge rules, and `newFirst`.
- On the iPad simulator: with Buildings marked CDN-only, the app downloaded, verified and installed the 35-page pack from `lcw pack serve` at launch, and Buildings appeared first in the theme picker with the NEW badge. After Buildings went back into the bundle, the next launch retired the downloaded copy and refused to reinstall it ("Theme buildings already exists").
- Buildings is bundled again in this change (`content/remote.json` is empty), because there is no live host yet.
- Manual check still needed on an iPad: open a NEW theme (its badge clears), open a new picture (its badge clears, it stays at the front).

## 2026-11-13: Content hosting on Firebase Hosting

**What changed (owner: "use firebase for hosting … set up everything"):**
- New Firebase project **`littlecolorworld-content`** ("Little Color World", hosting only, no Analytics) under the owner's account; site `https://littlecolorworld-content.web.app`. The app has no Firebase SDK: it only downloads plain files. CLAUDE.md's "no Firebase" rule now says "no Firebase SDKs", with Hosting allowed; ROADMAP D4 decided.
- `firebase.json` (public folder `content/cdn`, leaves out `release.json` and the README; manifest cached 5 minutes, packs one year and immutable) and `.firebaserc`. `.firebase/` is gitignored.
- Published packs now live in **`content/cdn/` (committed)** instead of `dist/`: a Firebase deploy replaces the whole site with that folder, so it must survive a fresh checkout.
- New `npm run lcw -- pack deploy [--dry-run]`: checks the manifest signature against the app's production key and every file's size and SHA-256, then runs `firebase deploy --only hosting`.
- `CONTENT_HOST` in `src/features/content-updates/config.ts` is now `littlecolorworld-content.web.app`.

**Verified:**
- First (empty) deploy released; the live site answers 404 for `/v1/manifest.json`, which the app treats as "nothing new".
- On a throwaway preview channel (deleted afterwards), a dev-signed Buildings pack served with a valid signature, all 35 pages and pack.json matching their SHA-256 byte for byte, the expected cache headers, and `release.json` / README not published.
- `pack deploy` refuses with no manifest, an empty production key, or a manifest not signed with the production key.
- Typecheck and lint are clean; 735/735 tests pass.

**Next (owner):** run `npm run lcw -- pack keygen`, paste the printed key into `PUBLIC_KEY_HEX`; then publish with `pack build` → `pack manifest` → `pack deploy`, and commit `content/cdn/`. Decide before release whether to put a custom domain in front (switching later needs an app update).

## 2026-11-13: New Vegetables theme, delivered over the CDN (30 pages); remote download tested end to end

**What changed (owner request: "add new theme as vegetables and test the remote download"):**
- New theme `vegetables` ("Vegetables", 🥕, `#D9722B`, order 13, cover `veg-07` Carrot), **CDN-only**: listed in `content/remote.json`, so it is not in the app bundle (still 530 bundled pages).
- 30 pages `veg-01` … `veg-30` from the owner's "N007 Vegetable" pack, converted by the new `tools/vegetables/generate.ts`. This pack paints white shapes on top of dark ones, and some drawings (Spinach, Onion, Cabbage) are a dark silhouette with the white inside painted over it. Each source is flattened to the ink a viewer sees (dark added, white cut out, in drawing order), then converted as is: every white area a part, lines exactly as drawn. The fuller converter thinned this pack's thin inner lines away and read its thick outlines as solid shapes, so it is not used here.
- Built pack `content/cdn/v1/packs/vegetables/1` (30 pages, 1.0 MB). It is not live: publishing needs the production key (`pack manifest` + `pack deploy`).
- No licence file came with the pack: provenance rows say "to be confirmed by the owner".

**Verified:**
- All 30 pages import with 0 errors and 0 warnings; `lcw page validate` passes 560/560 pages. I checked previews (Onion, Spinach, Cabbage, Corn, Potato, Chili, Green Peas).
- **Remote download from Firebase, on the iPad simulator:** the pack, signed with the dev key, was deployed to a temporary Firebase preview channel, and the development build was pointed at it for the test. On launch the app downloaded and verified the manifest and all 30 pages, installed them and preloaded them ("Content check: 1 installed", no failures). Vegetables appeared first in the theme picker with the NEW badge. Inside, every picture had a NEW badge. A downloaded page (Carrot) opened in the colouring screen. Back in the picker, the theme's badge had cleared and Vegetables was back in its usual place.
- Afterwards: the dev config was put back to localhost, the preview channel was deleted, and the dev-signed manifest was removed (the live site still answers 404 for the manifest).
- Typecheck and lint are clean; 735/735 tests pass.

**Next (owner):** `npm run lcw -- pack keygen` and paste the key into `PUBLIC_KEY_HEX`, then `npm run lcw -- pack manifest` and `npm run lcw -- pack deploy` to make Vegetables live for everyone; commit `content/cdn/`.

## 2026-11-14: Trace and Color, first slice (letter A end to end)

**Why:** App Review rejected the first submission under 4.3(a)/(b) and 4.2.6 (spam: a tap-to-fill app like many others, mostly stock clipart). The owner chose to add Trace and Color to v1, with original, code-generated content. Owner decisions: two Home buttons; uppercase, lowercase, numbers and shapes; spoken letter names later; dotted guide line.

**What changed:**
- `src/engine/tracing/` (pure TS): `track.ts` measures a stroke and projects a finger onto a limited stretch of it; `trace.ts` advances progress only forward, only along the current stroke, only within reach of the traced part, only when the finger itself moves forward, and only from the start dot. Fast swipes are split into short steps.
- `src/content/schema/trace.ts` + `validateTrace.ts`: a trace item (set, order, strokes as one-subpath paths, `colorPageId`); checks length, page bounds, and that every stroke lies on a colourable part of its page.
- `tools/tracing/generate.ts`: hand-authored "ball and stick" strokes, thickened with canvaskit (`makeStroked` + union) into the colouring page, one part per stroke, in the new hidden theme `tracing`. Writes `content/trace.json`. Only **A** so far.
- `src/content/traces.ts` (bundled items, sets), `src/persistence/tracingRepository.ts` (finished tracings as `artwork` rows of kind `tracing`; no migration needed).
- Screens: `/trace` (sets), `/trace/set/[set]` (items, check sticker via the new `CatalogCard` `done` prop), `/trace/[itemId]` (`TraceScreen` + `TraceCanvas`). Home has a second button, "Let's Trace". The colouring screen's back button returns to the tracing set for tracing pages.
- Stub, shown openly: the abc, 123 and Shapes sets say "Coming soon" until their items are generated.

**Verified:**
- 23 new tests (engine, validation, bundled items against their pages, repository). Typecheck and lint clean; 758/758 tests pass.
- On the iPad simulator: Home shows both buttons; the sets screen, the ABC grid and the A screen render. A screen started half-traced showed ink on the finished and partly traced strokes and dots on the rest. The arrow was first misread as a "play" sign and is now a shaft with a head.
- Not yet verified: tracing with a real finger (the simulator cannot be dragged from here), and the "Color it!" step.

**Follow-up (owner: "when we color, show that state on the letter picker"):** the set grid's thumbnails and each set's cover on `/trace` now show the child's saved coloring of the item, like the theme pickers. Checked on the simulator with the owner's own orange "A": both screens show it, with the check sticker on the grid. Typecheck and lint clean; 758/758 tests pass.

**Next:** owner tries tracing A for feel (tolerance 56 units, about half the letter's thickness); then generate A–Z, a–z, 0–9 and shapes, polish the pickers, update docs/ASO.md and the screenshots.

## 2026-11-23: Trace and Color complete (72 items), listing and screenshots updated

**What changed (owner: "roll out this feature now and everything we designed"):**
- `tools/tracing/generate.ts` now makes all **72 items**: A–Z, a–z (on a dashed middle line at y 300, bowls of radius 135), 0–9, and 10 shapes (circle, square, triangle, rectangle, oval, diamond, heart, star, pentagon, hexagon). Strokes follow school order and direction; each glyph is centred automatically. Lowercase is thinner (88 instead of 104) so e, s and a keep holes you can see and colour. A stroke that closes on itself also gets its inside as a part (O, o, 0, the shapes).
- Items carry `guides` (worksheet lines): top line and baseline, plus the dashed middle line for lowercase. They are drawn behind the letter through the new `underlay` prop of `PageArtwork`.
- Set grid shows whole pages (`fit="contain"`, 4:3 cards), so lowercase reads small on its lines; the 123 cover is now "2".
- `validateTrace` no longer counts the page-sized background as part of the drawing (it let any stroke pass).
- App Store: docs/ASO.md has a new subtitle ("Toddler ABC Tracing & Painting"), keywords, promotional text, a Trace and Color paragraph, counts updated to 500 pictures in 12 themes, and draft "Notes for App Review". Screenshots: new 02-trace and 07-trace-color, 03-themes re-shot (it said 425), 10-for-parents re-shot (Home now has two buttons); 07-celebrate and 09-dinosaurs moved to `store/ios/retired/`. `tools/store/compose.py` skips shots without a raw capture.
- art/PROVENANCE.md: 72 rows, all generated in code.

**Verified:**
- All 72 pages import with 0 errors and 0 warnings; contact sheets of every glyph checked by eye (first pass found e, s, 6 and g wrong; fixed and re-checked).
- New test: every item is traced to the end by a simulated finger wobbling 20 units either side of the path, lifting between strokes. Plus each item validated against its page. Typecheck and lint clean; 972/972 tests pass.
- On the iPad simulator: sets screen, abc and Shapes grids, and the g, E and Star tracing screens (lines behind the letter, arrow direction right).
- Screenshots: the 12 coloured letters for 07 were rows added to the simulator database for the capture and removed afterwards; the B in 02 was a screen started half-traced for the capture, then reverted.
- Not verified here: tracing with a real finger on an iPad.

**Next (owner):** try tracing on a real iPad (ideally with a child); fill in the Owner lines of "Notes for App Review"; archive and resubmit. The app preview video still shows colouring only (accurate, but it could show tracing too).

## 2026-11-23: Tracing letters colour as one shape

**What changed (owner: "instead of showing overlapping shapes can we have one uniform shape; B and b look ugly"):** the generator now merges all of an item's thickened strokes into one outline (canvaskit union) instead of one overlapping part per stroke. The letter is one region (`letter`, filled even-odd); each hole at least the ages 2–3 minimum part size (0.4% of the page) is its own part (`inside-N`: the two in B, the insides of b, e, 8, O and the shapes); holes from 400 units² up to that stay open (A's small triangle, the curl of g); smaller slivers where strokes meet are filled in. Holes are found by nesting, because Skia's merged outline does not wind them the opposite way. Tracing strokes are unchanged.

**Verified:** all 72 pages re-imported with 0 errors (the only warnings were the expected "region ids removed": colourings saved before this keep their old part names and show blank, as the owner's test A did on the simulator); `lcw page validate` 632/632; contact sheet of all 72 checked by eye. Screenshots 02 and 07 re-shot the same way as before. Typecheck and lint clean; 972/972 tests pass.

**Follow-up (owner: "small g looks weird"):** the g's tail curled tightly back into the bowl, closing a blob with a sliver in it. It is now a long, flat curve (down to y 640, then an elliptical arc 125 × 72 turning 145°) that ends below the bowl with a clear gap. Re-imported with 0 errors and 0 warnings; checked in the preview; tests pass.

## 2026-11-23: Tracing progress is saved and shown in the picker

**What changed (owner: "save trace state on the letter picker"):**
- `tracingRepository`: one `artwork` row per item (kind `tracing`, id `trace:<item>`) now holds where the child got to, `{v:2, stroke, progress}`, saved 0.6 s after the finger stops and on leaving the screen or the app (the coloring screen's autosaver), and at once when an item is finished. `status` becomes `completed` the first time and stays so when the child traces the item again. Rows from before (`{v:1}`, finished only) still read as finished.
- `restoreTrace` (engine) clamps a saved state to the item as it is now. The tracing screen restores it on opening, touches wait until it has, and a finished item reopens finished with "Color it!" showing. "Trace again" saves the fresh start.
- Thumbnails in the set grid and the set covers draw the crayon ink of the child's tracing over their coloring: new `TraceInk` (shared with the tracing screen, which adds the dots) through a new `overlay` prop on `PageArtwork`/`PageThumbnail`.

**Verified:** 5 new tests (restore clamping, repository: progress round trip, completed stays, old rows, separate from coloring). Typecheck and lint clean; 977/977 tests pass. On the simulator: the owner's finished A, G and I show full ink in the ABC grid with checks; a half-traced C (a row added for the test and removed afterwards) showed half ink in the grid and reopened at the same point with the lead dot there.

**Follow-up (owner: "abc looks thicker on the trace picker"):** stroke thickness is 104 for ABC, 123 and shapes and 88 for abc (so a, e and s keep their holes). The sets screen fitted each cover to its own drawing, which blew the short lowercase "a" up about 1.6×, so it looked thicker. Covers now share one frame (`frame` prop on `PageThumbnail`, the band x 112–912, y 70–760), so all four have the same scale. Checked on the simulator; lint clean, 977/977 tests pass.

**Follow-up (owner: "ABC, 123 and shapes don't look centred in the box"):** the shared frame kept each drawing where it sits on the page, and the frame leaves room for lowercase tails, so capitals, numbers and shapes rode high. `frame` on `PageThumbnail` now only sets the scale; each drawing is centred in its card. The frame moved to `TRACE_FRAME` (src/content/traces.ts) and the set grids use it too (they showed the whole page before). Checked on the simulator: sets screen and the ABC, abc and Shapes grids all centred, capitals still bigger than lowercase. Lint clean, 977/977 tests pass.

## 2026-11-23: Vehicles and Buildings cleared by their seller

**What changed:** the owner got written permission from the Vehicles and Buildings seller to use the packs in the app and in App Store screenshots (the pack licence alone only allowed physical products). All 65 rows in `art/PROVENANCE.md` now say covered, with a note to keep a copy of the seller's message with the pack. Licence status now: covered Animals, Monsters, Vehicles, Buildings (145 pages); likely Food (45); unclear Unicorns, Vegetables; not covered Dinosaurs, Sea Animals, Insects, Space, Flowers, Christmas (315 pages), awaiting replies.

**Verified:** text change only; every Vehicles and Buildings row checked to carry the new wording.

**Next (owner):** keep the seller's reply (screenshot or PDF of the Etsy message) next to the pack's licence file; wait for the other sellers before deciding what ships.

## 2026-11-23: Dinosaurs cleared by their seller

**What changed:** the owner got written permission from the Dinosaurs seller to use the pack in the app (the pack licence alone only allowed physical products). All 54 dino rows in `art/PROVENANCE.md` now say covered. The seller also confirmed App Store screenshots and the preview video (screenshots 01 and 03 and the video show dinosaurs), so those stay as they are. Licence status now: covered Animals, Monsters, Vehicles, Buildings, Dinosaurs (199 pages); Christmas has a paid licence offer ($89) under discussion.

**Verified:** text change only; every dino row checked to carry the new wording.

## 2026-11-23: Black eyes for Hatching Friends and Dino Triplets

**What changed (owner: "make the eyes black like the other dinosaurs"):** both pages have three dinosaurs (five or six eyes), but the converter keeps at most one pair of eyes black and turned the rest into colourable rings. `tools/dinosaurs/generate.ts` now takes `eyeAt` per page (as Animals does), listing every eye, so all of them stay solid black with their white highlight. `dino-33` and `dino-85` re-imported as version 2 with `--allow-removed`: the old ring parts (and the renumbered small parts, 4 ids per page) are gone, so a coloring of these two pages saved before this shows those few small parts blank.

**Verified:** previews of both pages checked by eye (every eye black with a highlight, eggs and bodies still colourable); typecheck and lint clean; 977/977 tests pass; 632/632 pages valid.

**Follow-up (owner: "also fix Three Eyes, first eye"):** `monster-42` had the same problem: the converter keeps at most two eyes black, so the first eye's pupil became a colourable spot. `tools/monsters/generate.ts` now lists all three pupils with `eyeAt`; re-imported as version 2 with `--allow-removed` (one part id, `part-10`, gone, so parts were renumbered and an older saved coloring of this page may show a few parts in the wrong colour or blank). Preview checked by eye: three black pupils with highlights, the coloured rings around them still colourable. Checks green (977/977 tests, 632/632 pages valid).

**Follow-up (owner: fix the eyes on Space pages Star Balloon, Comet, Star Friends, Three-Eyed Alien, Planet Friends, Moon Rainbow, Space Rover):** same cause; on these pages the guess picked the wrong pair or found none (more than two eyes, eyes like spots). `tools/space/generate.ts` now lists every eye with `eyeAt` for `space-08`, `16`, `17`, `38`, `65`, `79` and `86`. The Comet's body is not a closed outline in the source, so its eyes are top-level shapes: `eyeAt` in `tools/art/clipart.ts` now accepts top-level (depth 0) solid shapes as well as nested ones (no other page uses it that way, so none changed). The rover lost a part (its left eye), which raised its small-part budget past the validator's 80 regions; `maxRegions` lowered from 117 to 116. All re-imported with `--allow-removed`, so older saved colorings of these pages may show a few parts blank.

**Verified:** debug previews of all seven checked by eye (every eye solid black with its highlight). Typecheck and lint clean; 977/977 tests (the first run caught the rover's 81 regions); 632/632 pages valid.

**Noticed, not fixed:** on the Comet (`space-16`) the body itself is not colourable (its outline is open in the source, so a tap there fills the background).

**Follow-up (owner: "silly alien as well"):** `space-31` (Silly Alien, three eyes) had its third pupil opened as a colourable spot; all three pupils now listed with `eyeAt`, re-imported as version 2 with `--allow-removed`. Preview checked; typecheck and lint clean, 977/977 tests, 632/632 pages valid.

## 2026-11-23: Halloween theme (14 pages), first in the catalog

**What changed (owner: "create a Halloween theme, move it to the first page, add these SVGs"):**
- 14 pictures from the owner's "Cute Spooky SVG Bundle, Kawaii Halloween" (Etsy, `~/Desktop/Little Color World/Halloween.zip`, Pack 1 files 1, 3–9, 11, 12, 16–18, 20) copied to `art/svg/halloween/source/` and converted by the new `tools/halloween/generate.ts` (same converter as Christmas: no background, big and centred). Pages `halloween-01`..`14`: Happy Pumpkin, Little Bat, Ghost in a Hat, Magic Broom, Bubbling Pot, Sweet Candy, Little Spider, Spider Web, Candle Friend, Friendly Ghost, Little Vampire, Mummy, Spooky House, Little Witch.
- `content/themes.json`: new `halloween` theme (orange `#F28C28`, 🎃, cover Happy Pumpkin) at order 1, so it is the first card on the first catalog page; every other theme moved down one.
- `tools/art/clipart.ts`: an eye's highlight now always stays white. Before, a highlight bigger than the part minimum became a colourable part (Sweet Candy and Friendly Ghost draw big ones). Existing pages are unchanged until they are re-imported.
- Licence: the seller confirmed in writing that the app and App Store screenshots are covered (Etsy message 2026-11-23, screenshot `~/Desktop/Halloween Permission.png`); recorded in `art/PROVENANCE.md`.

**Verified:** all 14 imported with 0 errors and 0 warnings; debug previews of every page checked by eye (eyes black with white highlights, every part colourable). Typecheck and lint clean; 991/991 tests; 646/646 pages valid. Not yet looked at on the simulator.

**Next:** the unpublished Vegetables CDN pack still carries theme order 13, which now equals Buildings; rebuild it (`pack build vegetables`) before it is ever published. App Store text says "500 pictures in 12 themes"; update the counts once it is decided which themes ship.

## 2026-11-23: Smiles are one solid line

**What changed (owner: "remove that smile to color with single line, it looks ugly"):** clipart draws a smile as a thick black stroke, and the converter opened every thick stroke into an outline with a thin colourable sliver inside. `tools/art/clipart.ts` now keeps a stroke solid, as drawn, when it is a face stroke: it would open into a sliver (on average under 16 units wide and more than 7 times longer than wide), it has no holes (so open mouths with teeth still open), it is 0.6 to 3 eye widths across and no more than 0.86 as tall as wide, and it sits beside or below a detected eye. Letters, stripes, bars, grilles, sprinkles, gills, monster curls and spots still open as before; an earlier, looser rule caught all of those and was narrowed after reviewing every hit.

**Pages updated (64):** the 10 Halloween pages with a smile, and 54 others re-imported one by one with `--allow-removed`: animal-06, christmas-27, food-01, food-16, food-18, food-22, insect-firefly, insect-grasshopper-01, insect-ladybug-01, insect-slug, insect-snail-01, insect-spider-01, insect-walking-stick, insect-weevil, insect-worm, monster-29, sea-anglerfish, sea-clownfish-01, sea-crab-01, sea-eel, sea-fish-01, sea-fish-02, sea-fish-03, sea-hammerhead, sea-hermit-crab, sea-lobster, sea-manta-ray, sea-narwhal-02, sea-narwhal-03, sea-octopus-01, sea-octopus-02, sea-otter-02, sea-penguin-01, sea-seagull-03, sea-seal-01, sea-seal-02, sea-seashell-01, sea-shark-01, sea-shark-02, sea-shrimp, sea-starfish-01, sea-starfish-02, sea-starfish-04, sea-turtle-03, sea-whale-01, sea-whale-02, sea-whale-shark, space-11, space-17, space-20, space-21, space-25, space-33, space-38. All other pages were left exactly as they were (a first full re-import also picked up small unrelated changes in 275 pages, so it was rolled back from a backup and only these pages re-imported). A saved coloring of one of these pages loses its smile part.

**Verified:** every stroke the rule keeps solid was reviewed on crop sheets, and previews of all updated pages checked by eye. Typecheck and lint clean; 991/991 tests; 646/646 pages valid.

**Not covered:** smiles on pages where no eye is detected (eyes the converter cannot find, e.g. some dinosaurs, monsters and animals) are unchanged; they can be fixed page by page with `eyeAt`.

**Follow-up (owner: "add it to svgs", 10 more from the same bundle):** Pack 2 files 7, 10, 11, 14, 15, 16, 19, 21, 22, 24 copied as `art/svg/halloween/source/halloween-p2-<nn>.svg` and added as `halloween-15`..`24`: Happy Skull, Moon and Clouds, Black Cat, Scarecrow, Bony Hand, Crossbones, Night Owl, Pumpkin Head, Mummy Walk, Count Vampire. Six needed `eyeAt` so their eyes stay solid black (the skull's sockets, the pumpkin head's triangle eyes and nose, the mummy's and vampire's eyes, the scarecrow's eyes, and the cat's two eyes, which came out different from each other). Same licence (the seller's written permission covers the bundle). Halloween now has 24 pages. Debug previews of all 10 checked by eye.

## 2026-11-23: Vegetables cleared by its seller

**What changed:** the owner got written permission from the Vegetables seller to use the pack in the app; all 30 `veg-` rows in `art/PROVENANCE.md` now say covered. Still to confirm: that the permission covers delivering the pages as downloads from the content server (this theme ships over the CDN only). Owner decision: Vegetables pictures are not used in App Store screenshots or the preview video.

**Verified:** text change only.

**Follow-up (owner: 10 more, "use it in halloween"):** Pack 3 files 3, 5, 6, 7, 8, 10, 11, 12, 14, 15 copied as `halloween-p3-<nn>.svg` and added as `halloween-25`..`34`: Wizard Frog, Skeleton Fox, Pumpkin Puppy, Witchy Owl, Pumpkin Piggy, Witch Frog, Monster Monkey, Mummy Kitty, Pumpkin Bear, Bat-Wing Deer. Pack 3 draws eyes as plain black ovals with no highlight, and noses, mouths and jack-o'-lantern faces as solid shapes, so the converter opened them all into colourable rings. New opt-in `keepSpots` option in `tools/art/clipart.ts` keeps loose solid shapes black, in both the loose-spot step and the thick-black ("ridge") step; black areas joined to lines (ears, tails) still open. Used on pages 25–33 (the deer has highlighted eyes and converts normally). No other theme uses the option, so no other page changed. Halloween now has 34 pages.

**Verified:** debug previews of all 10 checked by eye (eyes, noses and pumpkin faces black; hats, costumes and pumpkins colourable).

**Follow-up (8 more from Pack 4):** files 1, 5, 10, 11, 14, 16, 17, 20 copied as `halloween-p4-<nn>.svg` and added as `halloween-35`..`42`: Howling Wolf, Ghost Kitty, Top Hat Skeleton, Flying Pot, Magic Mirror, Pumpkin Ghost, Skeleton Dance, Flying Witch. Their eyes have highlights and convert normally; only Pumpkin Ghost needed `keepSpots` to keep its jack-o'-lantern face black. Halloween now has 42 pages. Debug previews of all 8 checked by eye.

**Follow-up (3 more from Pack 5):** files 1, 2, 4 copied as `halloween-p5-<nn>.svg` and added as `halloween-43`..`45`: Trick-or-Treat Ghost, Heart-Eyes Pumpkin, Cat in a Pot. The ghost needed `keepSpots` to keep its candy basket's jack-o'-lantern face black. Halloween now has 45 pages. Debug previews checked by eye.

## 2026-11-24: Skeleton Fox removed from Halloween

**What changed (owner: "remove skeleton fox from halloween"):** `halloween-26` deleted (page JSON and generated SVG), dropped from `tools/halloween/generate.ts` with a note that its number is not reused, and its provenance row marked removed. The source drawing stays in `art/svg/halloween/source/halloween-p3-05.svg`. Halloween now has 44 pages. A child's saved coloring of this page, if any, no longer has a page to open.

**Verified:** index regenerated; typecheck and lint clean; tests and page validation below.

## 2026-11-24: Construction theme (20 pages), licence not yet cleared

**What changed (owner: "create new theme Construction, cement truck as cover"):** 20 vehicles from the owner's FunnyStrokeCo "Construction Vehicle" pack (`~/Desktop/Little Color World/02_CONSTRUCTION_VEHICLE/SVG`) copied to `art/svg/construction/source/` with the pack's licence file, and converted by the new `tools/construction/generate.ts` (no background, big and centred, `eyes: false` as the vehicles have no faces). Pages `construction-<name>`: Cement Mixer (cover), Backhoe Loader, Bulldozer, Cherry Picker, Compactor, Crane Truck, Dump Truck, Excavator, Flatbed Truck, Forklift, Motor Grader, Pickup Truck, Road Roller, Scissor Lift, Skid Steer, Little Dump Truck, Tower Crane, Tractor, Wheel Loader, Wrecking Ball. New `construction` theme (yellow `#E8A317`, 🚧) at order 16, after Buildings.

**Licence: NOT cleared.** The FunnyStrokeCo Standard License caps commercial use at 500 end products and allows digital products only when the art is flattened so vectors cannot be extracted. The app may sell more than 500 copies and stores pages as vector outlines, so the theme must not ship until the owner buys the Extended Commercial License and the seller confirms app use (and App Store screenshots) in writing. Recorded in `art/PROVENANCE.md`.

**Verified:** all 20 imported with 0 errors and 0 warnings; debug previews checked by eye.

**Follow-up (2026-11-24):** the owner bought FunnyStrokeCo's Extended Commercial License for the Construction pack, which removes the 500-product cap. Remaining check: the extended licence text (or a written reply from the seller) must allow use inside an app, where pages are stored as vector outlines, and in App Store screenshots. Provenance rows updated.

## 2026-11-25: Christmas cleared (paid licence)

**What changed:** the owner paid RheyaStudio's custom $89 "Commercial App Usage License" for the Kawaii Christmas pack. It covers the app on all platforms and future versions, delivery from our servers, saving finished pictures, App Store screenshots and promotional videos, perpetual and irrevocable. Owner accepted the seller's note that some designs may be AI-made, with liability capped at the fee; all 30 pages were reviewed on 2026-11-24 and none resembles a famous character or brand. All 30 `christmas-` rows in `art/PROVENANCE.md` now say covered.

**Next (owner):** keep the licence PDF and the Etsy receipt with the pack.

## 2026-11-25: Licence bought for Sea Animals, Insects, Space and Flowers (terms to check)

**What changed:** the owner bought the seller's "Unlimited Commercial License for one set" (Etsy listing 1770786009). Etsy pages can't be read from here, so its terms are not yet checked: it must allow use inside an app (not only physical products) and App Store screenshots, and "for one set" may mean one licence per pack (four packs). Provenance rows for the four packs note the purchase; they stay not covered until the terms are confirmed.

**Follow-up:** the licence's terms (pasted by the owner): "applies to one single SVG file/bundle listing; purchase a separate commercial license for multiple bundles", granting use on "unlimited physical end products". So it does not cover the app (physical products only) and covers one of the four packs. The four packs stay not covered; the owner needs written permission or a custom app licence from the seller (Jodelyn Paet).

**Follow-up:** the rest of the licence says it may not be used "for digital products like Instagram highlight icons, app icons, or any digital form". The bought licence explicitly excludes the app.

## 2026-11-25: Insects theme replaced with a new pack (30 pages)

**What changed (owner: "remove all the insects and replace them with these; I have the licence"):**
- The 33 old Insects pages (`insect-<name>`, from the pack whose licence forbids digital use) are deleted: page JSON and generated SVGs. Their source drawings stay in `art/svg/insects/source/`; their generator is kept as `tools/insects/generate-retired.ts` (marked do-not-run) and their provenance rows are marked removed.
- 30 new pages from the owner's insect pack (`~/Desktop/Little Color World/Insects`, potrace SVGs) copied to `art/svg/insects/bugs/` and converted by a new `tools/insects/generate.ts`, ids `bug-<name>` so no old id is reused (a saved coloring of an old page can never open on different art). Butterfly, Ant, Aphid, Bumblebee, Caterpillar, Cicada, Click Beetle, Damselfly, Dragonfly, Earwig, Bug Eggs, Firefly, Honeybee, Fly, Hoverfly, Bug Net, Ladybug, Leafhopper, Mayfly, Mosquito, Moth, Wasp Nest, Praying Mantis, Shield Bug, Cocoon, Silverfish, Stag Beetle, Stick Insect, Wasp, Weevil. Theme cover is now `bug-butterfly`.
- `eyes: false` for the pack (the bugs have no faces; a ladybird spot was taken for an eye and left white). The Mayfly's line width measured twice its real thickness and thinning erased its lines; it gets `target: 29`.

**Verified:** all 30 imported with 0 errors and 0 warnings; debug previews of all 30 checked by eye.

**Open:** record the new pack's seller and licence text (owner says it is licensed); App Store screenshot 06 shows the old Butterfly and must be re-shot (`tools/store/colors.json` still has the old `insect-butterfly-01` entry).

**Follow-up (owner: "fix butterfly, inside the wing the lines don't look good"):** the Butterfly's inner wing curves stopped short of the body (a loose, tapered line end), and its upper and lower wings were one shape. `tools/insects/generate.ts` now takes `close` lines per page; the Butterfly gets four, measured from the drawing: each inner curve continued into the body outline, and each wing notch extended to the body. Each side is now an outer band, an inner panel and a lower wing (plus its spot). Previews checked by eye.

**Follow-up (owner: "it looks terrible, no uniformity between strokes, width is wrong as well"):** the pack draws thick outlines and thin, tapered inner lines, and thinning everything by one amount made the inner lines thinner still (and the added closing lines a third width). New dev-only preprocessing step `tools/art/uniform_lines.py` (driven by `tools/insects/uniform_all.sh`): renders each source onto the page, reduces every line to its centre line (skeleton, short stubs pruned), redraws it with a round pen of width 10.5, keeps only blobs where a line ends (antenna knobs) solid, and traces the result back to smooth outlines in `art/svg/insects/bugs-uniform/`. The Butterfly's four closing lines are drawn in this step, so they match. `tools/insects/generate.ts` reads the uniform files and passes the new `lineWidth` option to `addClipartRegions` (`tools/art/clipart.ts`), so they are not thinned again (the Mayfly measured 28 for lines of 10.5 and was being thinned away). The Caterpillar uses a higher solid threshold so its feet are lines, not blobs. Needs rsvg-convert and Python with numpy, scipy, scikit-image and pillow (a throwaway venv); the app never runs it, and the outputs are committed.

**Verified:** all 30 re-imported with 0 errors and 0 warnings; plain previews of all 30 checked by eye (one line width throughout); typecheck, lint, tests and page validation below.

## 2026-11-25: Sea Animals theme replaced with the Cute Fish pack (41 pages)

**What changed (owner: "I found a replacement for sea animals and got the permission to use it too"):**
- The 98 old Sea Animals pages (`sea-<name>`, from the pack whose licence forbids digital use) are deleted: page JSON, generated SVGs and their source drawings. Their generator is kept as `tools/sea-animals/generate-retired.ts` (marked do-not-run) and their provenance rows are marked removed.
- 41 new pages from the owner's "Cute Fish" pack (`~/Desktop/Little Color World/sea animals/selected`, 41 SVGs) copied to `art/svg/sea-animals/fish/NN.svg` and converted by a new `tools/sea-animals/generate.ts`, ids `ocean-<name>` so no old id is reused. Clownfish, Oarfish, Happy Fish, Crab, Sturgeon, Angelfish, Carp, Lionfish, Seahorse, Flying Fish, Sea Urchin, Sea Anemone, Stripy Fish, Arowana, Perch, Fancy Fish, Sea Plant, Betta Fish, Sea Grass, Butterflyfish, Honeycomb Fish, Tetra, Discus Fish, Sea Sponges, Kelp, Flowery Fish, Grouper, Clam and Pearl, Hammerhead Shark, Goldfish, Squid, Sunfish, Sea Turtle, Starfish, Leafy Sea Dragon, Eel, Guppy, Leafy Plant, Anglerfish, Koi, Sea Snail. No seabed or bubbles. Theme cover is now `ocean-clownfish`.
- `uniform_lines.py` moved to `tools/art/` (shared with any future pack).

**Verified:** all 41 imported with 0 errors and 0 warnings; debug previews of all 41 checked by eye. Typecheck ok, lint ok, 981/981 tests (per-page tests went from 98 to 41 sea pages), 636/636 pages valid.

**Open:** record the Cute Fish seller and permission text (owner says permission is given) and whether it covers App Store screenshots; screenshot 08 (old Orca) must be replaced (`tools/store/colors.json` still has `sea-orca`). The Oarfish and Arowana have many very small scale cells; check them on an iPad.

**Follow-up (owner: "we don't have to change every shape to colour, it looks ugly now; fix it based on the original SVGs"):** the one-width redraw is dropped for this pack (`tools/sea-animals/uniform_all.sh` and `art/svg/sea-animals/fish-uniform/` removed). The generator now converts the original drawings the standard way (like Halloween and Christmas), so shapes are as drawn and scales and fin rays stay lines instead of tiny areas. Two pages lost thin lines to thinning and set `lineWidth`: Betta 10.5 (not thinned), Starfish 13 (keeps its dots and black eyes). Pages re-imported with `--allow-removed` (they have never shipped). Debug previews of all 41 checked by eye.

**Follow-up (owner: Betta, Crab eyes, Clownfish, Hammerhead eyes, and the circles on Lionfish, Seahorse, Sea Sponges, Squid, Sunfish, Tetra "all look bad"):** thinning to the Animals thickness hollowed pupils, opened solid dots into thin rings and turned thin inner lines into hairlines. These 10 pages now use `asDrawn`: shapes merged (nonzero union, as a viewer sees them) and converted with `addClipart`, lines exactly as drawn. `addClipart` gained `smallParts` (default off, so Vegetables is unchanged): areas below the part minimum but above the small-part minimum become colourable `small-` parts, and only eye shines stay white. Compared side by side with the source drawings; all 10 match. The Betta no longer needs `lineWidth`.

**Follow-up (owner: "reduce the stroke thickness for all sea animals and keep it consistent with other svgs"):** new `--cap` mode in `tools/art/uniform_lines.py`, run by `tools/sea-animals/thin_all.sh` into `art/svg/sea-animals/fish-thin/`: lines wider than 10.5 (the other packs' thickness) are trimmed to 10.5 around their centre line; thinner lines keep their drawn shape, pupils stay solid, and small separate shapes (dots, the Sunfish's little rings, brows) are kept exactly as drawn. All 41 pages now take one path: `addClipart` with `smallParts` on the trimmed drawings (the per-page `lineWidth`/`asDrawn` settings are gone). Plain previews of all 41 checked by eye: one line weight across the pack, eyes and dots as drawn.

**Follow-up (owner: "make squid, seahorse, koi, angelfish, arowana eyes back to original"):** trimming had hollowed these eyes (pupil and shine read as thick lines). `uniform_lines.py` gained `--keep x,y,r`: the drawn shape at that point is kept exactly as drawn within the circle. `tools/sea-animals/thin_all.sh` sets it for each of those eyes, and for the Squid's solid mouth. Compared side by side with the sources: all match.


## 2026-11-25: Flowers theme replaced with the Simple Flowers pack (24 pages)

**What changed (owner: "remove flowers and add these, I have got the permission to use them"):**
- The 40 old Flowers pages (`flower-NN`, "Bold Flowers", whose licence forbids digital use) are deleted: page JSON, generated SVGs and source drawings. Their provenance rows are marked removed.
- 24 new pages from the owner's "Simple Flowers" pack (`~/Desktop/Little Color World/Flowers/Selected`, the 25 SVGs the owner pasted, 1 to 25) copied to `art/svg/flowers/simple/NN.svg`, ids `bloom-<name>` so no old id is reused: Sunflower, Coneflower, Wild Rose, Baby's Breath, Hibiscus, Magnolia, Orchid, Black-Eyed Susan, Phlox, Tulip, Carnation, Little Sunflower, Lavender, Buttercups, Big Tulip, Hollyhock, Big Hibiscus, Poppy, Zinnia, Daisy, Rosebud, Rose, Pink Carnation, Lupine. Source 01 (Yarrow) is left out: its tiny florets are far over the region limit and without them nothing is left to colour. Theme cover is now `bloom-sunflower`.
- Converted like the Sea Animals pack: `tools/flowers/thin_all.sh` (`uniform_lines.py --cap`) trims lines over 10.5 into `art/svg/flowers/simple-thin/`, also drawing closing lines where the Hibiscus, Big Hibiscus and Pink Carnation petals were open; `tools/flowers/generate.ts` then runs `addClipart` with `smallParts`. (The standard `addClipartRegions` left outer carnation and hibiscus petals uncoloured.)
- `updater.test.ts` reads `bloom-rose.json` instead of the removed `flower-03.json`.

**Verified:** all 24 imported with 0 errors and 0 warnings; colour-filled previews of all 24 checked by eye (every petal and leaf colourable except the Carnation's hair-thin leaves, which stay as drawn). Typecheck ok, lint ok, 965/965 tests, all pages valid.

**Open:** record the Simple Flowers seller and permission text and whether it covers App Store screenshots.

## 2026-11-25: Flowers 26 to 70 added (66 Flowers pages)

**Changed:** the owner asked for the rest of the Simple Flowers pack ("don't redraw, keep stroke width same as other svgs"). 42 of sources 26 to 70 are now `bloom-<name>` pages, made the same way as the first 24: lines over 10.5 trimmed to 10.5 (`tools/flowers/thin_all.sh`), thinner lines and dots as drawn, every white area colourable.
- Closing lines added in `thin_all.sh` where the artist left outlines open: 42 Pinwheel Flower, 59 Dog Rose, 61 Star Lily (stems open at the bottom, so the joined leaves leaked into the background) and 49 Hibiscus Bloom (two petals open at the stamen).
- Left out: 46 Wildflowers, 64 Sweet Pea, 66 Chamomile. They are sketchy drawings with dozens of broken lines, so most leaves and petals would not be colourable.
- `tools/art/clipart.ts` `addClipart`: a small part whose outline collapses to almost no area when grown (a thin sliver folding over itself) now stays white instead of failing the import (Morning Glory, Chamomile). This only changes parts that the validator would reject, so existing pages are unaffected.

**Verified:** all 42 imported with 0 errors; colour-filled previews of all 42 checked by eye. Typecheck ok, lint ok, 1007/1007 tests, 662/662 pages valid.

**Open:** the Simple Flowers licence record, as above.

## 2026-11-25: Flowers cover is the Daisy

**Changed:** `content/themes.json` Flowers cover `bloom-sunflower` → `bloom-daisy` (owner request).

**Verified:** typecheck ok, 1007/1007 tests, 662/662 pages valid.

## 2026-11-25: Theme covers with a coloured-in background fill the card

**Changed:** when a child had coloured a cover picture's background (Space, Animals, Vehicles), the theme picker showed that colour only on the page rectangle, with white bands and the card's white frame around it. `PageThumbnail` (fit `content`) now fills its whole box with the background's colour, and `CatalogPager`'s `ThemeCard` drops the white frame (`bleed`) when the cover's background is coloured. Covers without a coloured background look as before.

**Verified:** typecheck ok, lint ok, all tests pass; checked on the iPad simulator (Space and Animals cards fill edge to edge; the others unchanged). Vehicles sits on the next picker page and uses the same code.

## 2026-11-25: Space replaced with the owner's new space pack (25 pages)

**Changed:** the owner asked to replace the Space pictures with a new pack they have permission to use ("replace space svgs with these"). The 61 `space-<nn>` pages, their SVGs and sources (`art/svg/space/source/`) are removed; 25 new `orbit-<name>` pages come from `~/Desktop/Little Color World/Space/01_mercury.svg` to `25_comet3.svg` (the nine planets, four astronauts, three rockets, moon, two UFOs, two satellites, sun, space shuttle, moon rover, comet). Made like Flowers and Sea Animals: lines over 10.5 trimmed to 10.5 (`tools/space/thin_all.sh`, sources copied to `art/svg/space/pack/`), thinner lines, eyes and dots as drawn, every white area colourable, no background, big and centred (`tools/space/generate.ts`). The old generator is kept as `tools/space/generate-retired.ts` (its sources are gone).
- Closing line added for 16 Lift Off: the smoke cloud was open between its two middle puffs, so it filled the background.
- The Space cover is now `orbit-rocket` (was `space-70`). Children's saved colourings of the removed pages are no longer shown, the same as for the earlier pack replacements.
- `art/PROVENANCE.md`: 25 `orbit-*` rows; the old rows are marked removed.
- Not updated: `tools/store/colors.json` (store screenshot colours) still names `space-70`, and already named the removed `sea-orca`. Update it before the screenshots are next remade.

**Verified:** all 25 imported with 0 errors; leak map and colour-filled previews of all 25 checked by eye. Typecheck ok, lint ok, 971/971 tests (36 fewer pages, so 36 fewer per-page tests), 626/626 pages valid. Not yet checked in the simulator.

**Open:** record the space pack's seller, permission text and whether it covers App Store screenshots.

## 2026-11-25: Christmas cover pattern fills the card

**Changed:** a coloured cover background that is a pattern (the Christmas tree's red dots) stopped at the page rectangle, so the white card showed around it. A solid colour already covered the card because the page is larger than the drawing. `PageThumbnail` now paints that same background fill across the whole cover, outside the page clip, so the pattern continues to the border.

**Verified:** typecheck and lint clean; 972/972 tests, including `viewRectInPage`. Not yet checked on the simulator.

## 2026-11-25: Space eyes put back as drawn

**Changed:** trimming the Space lines had hollowed the pupils on Jupiter, Neptune, the Space Shuttle and the Moon Rover (a solid eye with a shine became a lumpy ring). `tools/space/thin_all.sh` now keeps those eyes exactly as drawn (`--keep`), the same way the sea-animal eyes were restored. The other 21 pictures' eyes were already solid and were left as they are. The four pages were re-imported as version 2 with `--allow-removed`, so a coloring of one of them saved before this may show a few parts blank.

**Verified:** each restored eye compared side by side with the original drawing; the four pages imported with 0 errors and 0 warnings. Typecheck and lint clean; 972/972 tests.

## 2026-11-25: Every Space eye kept exactly as drawn

**Changed:** the owner asked for all Space eyes to match the original drawings exactly, not only the four fixed earlier. `tools/space/thin_all.sh` now keeps every eye as drawn (`--keep`, pupil and shines) on all 21 pictures with a face: the nine planets, the four astronauts, Rocket, Moon, Satellite, Sun, Space Shuttle, Moon Rover, Smiley Satellite (its single eye) and Comet. Big Rocket, Lift Off and the two UFOs have no face and are unchanged. Pages whose lines changed were re-imported as version 2 with `--allow-removed`, so a coloring of one of them saved before this may show a few parts blank.

**Verified:** all 41 eyes compared side by side with the original renders (pixel difference under 1.8% for most, 3–9% on Rocket, Sun and Comet from a sub-pixel shift, shapes identical by eye); 21 pages imported with 0 errors and 0 warnings; previews checked. Typecheck and lint clean; 972/972 tests. Not yet checked on the simulator.

## 2026-11-25: 45 more Space pictures (Space now 70)

**Changed:** the owner asked to add the rest of the space pack ("lets add these svgs for coloring, dont redraw and keep eyes same"). 45 new `orbit-*` pages from sources 26–74 (`tools/space/generate.ts`, made exactly like the first 25): comets, asteroids, five aliens, the teddy and alien UFOs, Star Ship, ringed and heart planets, Solar System, Moon Flag, Meteor Shower, Solar Eclipse, Black Hole, Galaxy, Star Rocket, Telescope, more planets (Mercury, Mars, Earth, Jupiter, Saturn, Venus, Uranus, Pluto, Neptune, Moon, Sun), Space Rover and Happy Rocket. Titles follow the drawings, since some file names do not (`37_galaxy` is a planet with a rocket).
- Eyes and other solid shapes kept exactly as drawn (`--keep` in `tools/space/thin_all.sh`): every pupil with its shines, the visor on Moon Flag, the dark UFO openings, the rocket window's pupil, the eclipse disc and its solid rays, the meteors' small eyes. Black Hole is not trimmed at all (`--width 60`): its thick swirl arms are the drawing.
- Left out: 31 and 43 were not in the owner's set; 58 is the same file as 56 and 61 draws the same as 59.
- Space Docking had 120 regions (the solar-panel grids), over the 80 allowed for age 4-5. The owner chose to colour each panel as one region with its grid lines still drawn: new `merge` option on `addClipart` (`tools/art/clipart.ts`), used by `DOCKING_PANELS` in the generator. It now has 71 regions; the hose crossing the left panel stays separate.
- `art/PROVENANCE.md`: 45 rows.

**Verified:** every page compared with its original for ink the trim removed in lumps (not slivers along thick lines); each such spot checked side by side by eye and fixed where it was an eye or solid shape (Planet Hug's right eye touching the hand, Star Ship's eye shines, the Alien UFO opening, Meteor Shower eyes, the rocket window in Planet and Rocket). All 45 imported with 0 errors; Earth Map and Space Docking keep one warning each (a small hole drawn in opposite directions). Previews of all 45 checked, and Space Docking's region map (each panel one region, hose separate). Typecheck and lint clean; 1017/1017 tests; 671/671 pages valid. Not yet checked on the simulator.

## 2026-11-25: Black Hole removed from Space (Space now 69)

**Changed:** the owner asked to remove the black hole picture. `orbit-black-hole` is gone from the generator, `content/pages`, `art/svg/space`, the previews and `art/PROVENANCE.md`; the page index is regenerated. Its source (`art/svg/space/pack/46.svg`) and its trim settings in `tools/space/thin_all.sh` stay, so it can come back by adding it to `PICS` again. It was added today and never shipped, so no saved colorings are affected.

**Verified:** no references left; typecheck and lint clean; 1016/1016 tests (one fewer page test); 670/670 pages valid.

## 2026-11-25: Vegetables theme removed (app and content pack)

**Changed:** the owner asked to remove the vegetables, from the app and from Firebase, because they did not look good. Vegetables was a CDN-only theme (pack `vegetables` v1, 30 pages). Removed: the theme from `content/themes.json`, `content/remote.json` (no remote themes now), the 30 `content/pages/veg-*.json`, the pack `content/cdn/v1/packs/vegetables/`, `art/svg/vegetables/` (pages and copied sources), the previews and `tools/vegetables/`. `art/PROVENANCE.md` rows are marked removed. Everything is still in git history; the owner's originals stay on the Desktop.
- **Firebase:** nothing to take down. The site (`littlecolorworld-content.web.app`) has never been deployed: `/v1/manifest.json`, the vegetables `pack.json` and a page all return 404 (checked 2026-11-25). Since a deploy publishes `content/cdn` as a whole, the pack can no longer go out. No device has it, so no saved colorings are affected.

**Verified:** no references left outside the history docs; typecheck and lint clean; 1016/1016 tests; 640/640 pages valid (the 30 vegetable pages were never in the bundle).

## 2026-11-25: Steam Train grille cleaned up

**Changed:** the owner said the bottom of the Steam Train looked crowded. The original drawing's cowcatcher has six plain solid bars; the converter had opened each into an outlined slot with its own tiny colour area (11 small parts in a thin strip). `tools/vehicles/generate.ts` now passes `keepSpots` for this page, so the bars stay solid black as drawn and the cowcatcher is one area to colour. A per-vehicle `rename` keeps the buffer beam as `part-2` and the cowcatcher as `part-3` (their size order swapped). `vehicle-steam-train-01` is now version 2, 20 regions; the removed ids `small-2`…`small-11` were the slots, so a saved coloring loses only those.

**Verified:** preview and debug preview checked against the source; typecheck and lint clean; 1016/1016 tests; 640/640 pages valid. Manual check needed on the iPad: open Vehicles, then Steam Train.

## 2026-11-26: Solar Eclipse moon is colourable

**Changed:** the owner asked to remove the solid black moon on the Space Solar Eclipse page (`orbit-solar-eclipse`) and keep only its outer circle, to colour. `tools/art/uniform_lines.py` has a new `--erase x,y` option: the separate piece of ink at that point (here the black disc with its shines) is removed, leaving the lines around it. `tools/space/thin_all.sh` uses it for source 45; the rest of the drawing is kept as before. (A first try that turned the disc into a second, inner circle was dropped at the owner's request.) Re-imported with `--allow-removed`: the dropped region ids only existed in that uncommitted first try.

**Verified:** re-imported with 0 errors (3 fillable regions: moon, sun, background); colour-filled preview checked by eye: one clean outer circle, no leftover marks. Typecheck ok, lint ok, 1016/1016 tests, 640/640 pages valid.

## 2026-11-26: Confetti when a picture is finished

**Changed:** the owner asked to replace the whole-picture star shower on the colouring screen ("looks ugly") with a confetti Lottie animation they supplied (`~/Downloads/coloring_celebration.json`, LottieFiles "ConfettiAnimation"). It plays with Skia's built-in Lottie player (Skottie, part of `@shopify/react-native-skia`), so no new dependency was added: `lottie-react-native` was asked for, but it would add a native package, and lottie-ios also skips this file's spin expressions and its Fill effects (the triangles would come out white). `src/features/coloring/Confetti.tsx` plays it once over the screen, scaled to cover, and takes no touches; `ColoringScreen` starts it on the child's own fill that completes the picture (as the shower did). With reduced motion the finish is only the haptic. The per-fill star pops are unchanged; the trace and photo screens still use the star shower. The file's After Effects spin expressions are baked into keyframes by `tools/art/bake-lottie.ts` into `assets/animations/coloring-confetti.json`.

**Verified:** typecheck ok, lint ok, 1016/1016 tests. On the iPad simulator with a temporary auto-play (reverted): ribbons sweep in, confetti falls over the whole screen and clears after about 5 s.

**Open:** the animation's licence (LottieFiles) is not recorded yet.

## 2026-11-26: Color by Number, first version (one picture)

**Changed:** the new activity planned in decision D12 (docs/ROADMAP.md, docs/UX.md "Color by Number").
- **Data:** `content/numbers.json` (schema `src/content/schema/number.ts`, registry `src/content/numbers.ts`). An item points at an existing coloring page and gives a palette of 2–6 plain colours, a number for each part, and preset colours for parts too small for a number. `validateNumberItem` checks it against the page: every colourable part numbered or preset, every colour used, and room for each number (`MIN_LABEL_RADIUS` 18 page units).
- **Engine** (`src/engine/colorByNumber/colorByNumber.ts`, pure): where each number goes (the roomiest visible spot, worked out from the shapes, so it never goes stale), the finished reference, the shown fills (presets, the pale tint on the picked number's empty parts, the child's fills), and "done" (every numbered part filled, any colour).
- **Owner tool:** `npm run lcw -- number pick <pageId>` writes `art/number-picker/<pageId>.html` (git-ignored): click a colour then parts, edit up to 6 colours, see the numbers where the app puts them; parts too small for a number are marked and come pre-coloured. "Copy result", save it to a file, then `npm run lcw -- number add <file>` checks and saves it (bumping the version). `npm run lcw -- number validate` checks all items.
- **App:** a third home button "Color by Number" (orange, new "12" icon), a picture list (`/numbers`, a picture shows the child's colours once started, else the finished picture; a check when done), and the screen (`/numbers/<id>`): tap to fill only, numbered paints, undo and start over, the finished picture top-right (tap to see it big), star pops per fill, and on the finishing tap the confetti plus a card with their picture beside the reference and a big ✓. A wrong colour still fills; nothing is graded. Progress autosaves as an ordinary colouring row saved as `number:<item id>` (`useColoringSession` takes a `saveAs` id), so it never mixes with free colouring of the same page and needs no database change.
- **Shared code:** `ColoringCanvas` takes an `overlay` (drawn above the outline) for the numbers.
- **First picture:** the Rocket (`number-rocket`, page `orbit-rocket`), 5 colours; colours chosen by Claude as a starting example for the owner to change in the picker.

**Verified:** typecheck ok, lint ok, all tests pass (engine, validator and bundled-item tests added). On the iPad simulator: home tile, list and the Rocket screen (numbers in colour dots, the picked number's parts tinted, presets coloured, reference top-right); the finish card checked with a temporary forced state (reverted). Not checked: tapping through to the end in the simulator (no tap tool here); the finish logic is covered by tests.

**Next:** the owner picks colours for the Rocket and the starter set (about 20–30 pictures with 5–15 big parts).

## 2026-11-26: Color by Number shows plain numbers

**Changed:** the owner found the numbers in coloured dots did not look good and asked for plain numbers inside the picture, like a printed worksheet. `NumberLabels` now draws each unfilled part's number in dark ink, in one size (see the next entry); the picker tool draws them the same way. The paints still show their number in their colour, and the picked number's parts still glow, so younger children can match by colour.

**Verified:** typecheck ok, lint ok, all tests pass; checked on the iPad simulator (Rocket: plain numbers in every part, glow on the picked number's parts).

## 2026-11-26: Color by Number numbers all one size; paint numbers outlined

**Changed (owner):** every number on the picture is now one size (32 page units, like a printed worksheet), shrinking only for a part too narrow for it (`numberSize`: min(32, 1.6 × room); every numbered part has at least 18 of room). The paint buttons' numbers are all white with a thin ink outline, so they look the same on every colour; before, each picked white or ink by how dark its paint was, and only the Rocket's red came out white. The picker tool uses the same number size.

**Verified:** typecheck ok, lint ok, all tests pass; checked on the iPad simulator (Rocket: even numbers on the picture; all five paints white with an outline).

## 2026-11-26: Color by Number starter set (23 pictures, drafts)

**Changed:**
- `npm run lcw -- number candidates` lists the pictures that suit Color by Number, by theme: 5–15 parts with room for a number and at most 12 tiny (pre-coloured) parts, cleanest first, marking the ones already added. 247 of the bundled pictures qualify.
- 22 more pictures added through `number add`, about two per theme, with colours drafted by Claude for the owner to adjust in the picker: Pumpkin Piggy, Ghost Kitty, Party Puppy, Shaggy Cow, Little Crest Dino, Dino Nest, Winged Unicorn, Caterpillar, Click Beetle, Crab, Stripy Fish, Saturn, Little Alien, Christmas Tree, Grumpy Fluff, Sailboat, Hot Air Balloon, Hot Dog, Tulip, Flower Bud, Clock Tower, Flatbed Truck (plus the Rocket). Each has 3–6 colours, a light numbered background, and tiny parts pre-coloured to suit (eyes ink, stems green, hat dots red, …). Cherry Pancakes was left out: the top of its stack is part of the page background.

**Verified:** `npm run lcw -- number validate` 23/23; the finished pictures rendered together and checked by eye; typecheck ok, lint ok, 1051/1051 tests (each item is checked against its page).

**Open:** owner review of the drafted colours (in the picker or in the app).

## 2026-11-26: Color by Number pictures open quickly

**Changed:** opening a Color by Number picture was slow (owner report). The screen searched each part's shape for the roomiest spot for its number every time it opened: 30–500 ms per picture on a Mac, and many times that on an iPad. The spots are now worked out once, when a picture is added (`npm run lcw -- number add`), and saved in the item (`labels`, [x, y, room]); the screen just reads them. `validateNumberItem` checks the saved spots still match the page (within 1 page unit), so `npm test` fails if a page's artwork changes without `npm run lcw -- number labels` (re-saves every item's spots, no version change). All 23 items have their spots saved.

**Verified:** typecheck ok, lint ok, 1053/1053 tests (new: saved-spot round trip, out-of-date spot rejected); `number validate` 23/23. Simulator: Dino Nest (the slowest, about 0.5 s of searching on the Mac) is fully drawn within 0.4 s of tapping. Not checked on a real iPad.

## 2026-11-26: Color by Number, 26 more pictures (49 in all)

**Changed:** 26 more pictures from `number candidates`, about two more per theme, with colours drafted by Claude in the same way (3–6 plain colours, a light numbered background, tiny parts pre-coloured to suit): Spooky House, Pumpkin Ghost, Highland Calf, Little Bull, Pterodactyl, Sleepy T-Rex, a second Winged Unicorn, Stag Beetle, Shield Bug, Clam and Pearl, Betta Fish, Uranus, Earth, Wreath, Christmas Pudding, Buzzy Blob, Sleepy Blob, Speedboat, Snowmobile, Fruit Tart, Fizzy Drink, Carnation Bud, Tall Tulip, Factory, Warehouse, Pickup Truck. Holes inside a picture (the wreath's middle, the gap inside Uranus's ring, a truck window) share the background's number, so they match the sky around them. Each was added through `npm run lcw -- number add`, so its number spots are saved.

**Verified:** `number validate` 49/49; the finished pictures rendered together and checked by eye; typecheck ok, lint ok, 1079/1079 tests.

**Open:** owner review of the drafted colours.

## 2026-11-27: Monsters and Unicorns licences

**Changed:** the owner says they now have permission to use the Monsters and Unicorns packs in the app. `art/PROVENANCE.md` updated on all 54 rows (40 `monster-*`, 14 `unicorn-*`); the Unicorns rows no longer say "unclear for the app".

**Update (owner, 2026-11-27):** the seller, Michael, gave the permission for both packs, and it covers App Store screenshots and the preview video. `art/PROVENANCE.md` updated. The permission text itself is not on file.

## 2026-11-27: Birds theme

**Changed:** a new Birds category (`birds`, 🐦, after Buildings), cover Flower Birdie. It has 30 pages, `bird-<name>`, from the owner's "kawaii-birds Bundle" (sources 1–30, `art/svg/birds/pack/`). The owner asked: "do not redraw do not modify eyes". So unlike Space and Flowers there is no line-trimming step: this pack's lines are already 8–9 page units wide, under the other packs' 10.5. Every line, eye and shine is used as drawn, and the white areas become colourable (`tools/birds/generate.ts`, addClipart smallParts, no background, big and centred). One outline was open: Angel Bird's lower tail feather stops short of the foot, which made the whole body background. `tools/birds/fix.sh` closes it with one short line (`--line`), with both eyes kept exactly as drawn (`--keep`). The licence PDF is kept as `art/svg/birds/pack/LICENSE-kawaii-birds.pdf` and recorded on all 30 rows of `art/PROVENANCE.md`.

**Verified:** all 30 imported with 0 errors and 0 warnings; the region previews were checked by eye (every body, wing and accessory is its own colourable part, and eyes are unchanged); `page validate` 670/670; typecheck ok, lint ok, 1109/1109 tests.

**Open:**
- Licence: the owner says they have permission to use the Birds pack (2026-11-27); `art/PROVENANCE.md` updated on all 93 rows. The permission text is not on file.
- Birds: 6 Color by Number pictures (2026-11-27).

## 2026-11-27: Birds, the rest of the pack

**Changed:** the other 63 sources (31–93) were added, so Birds now has 93 pages. Titles follow the drawings. Several are close variants of 1–30 (another witch owl, ballerina swan or bonnet bird), all kept as the owner asked for "the rest from the folder". As before, every line and eye is used as drawn; three lines are slightly over 10.5 (54, 72, 81 at 10.7–11.4) and were left as drawn. `tools/birds/fix.sh` now also handles:
- 43 Cherry Blossom Bird: each wing's top stopped short of the head (the body was background), closed with two short lines.
- 68 Scarf Goose: the wing's top and the tail's top feather stopped short of the back, closed with two short lines.
- 59 Flower Friends: the outer outline ended 1.5 units short of its start (import refused "Subpath is not closed"), so each subpath just gets its closing `Z`.

The eyes on the fixed pages are kept exactly as drawn (`--keep`). `art/PROVENANCE.md` has a row for each new page.

- 67 Feeding Time: its woven nest made 81 regions (over the 80 allowed for age 4-5), so the bottom rows of straws are coloured as one region, `nest-bottom` (their lines are still drawn); 67 regions now.

**Verified:** all 63 imported with 0 errors and region previews of every page checked by eye; `page validate` 733/733; typecheck ok, lint ok, 1172/1172 tests. The Birds list was opened in the simulator.

**Fixed:** the Birds pages had been imported without `--title`/`--subtitle`, so their titles came from the page id ("Bird Angel Bird"); all 93 re-imported with the titles and subtitles from `tools/birds/generate.ts`.

**Known:** Raincoat Duck's coat pocket is left white (the converter reads it as a shine), and Scarf Goose's back foot is open to the background. Both are small and left as drawn.

## 2026-11-27: Theme picker scrolls up and down

**Changed:** the theme picker (`CatalogPager`) now pages vertically instead of sideways, a full 3×3 page per swipe. The ◀ ▶ arrows on either side are replaced by ▲ ▼ buttons stacked at the bottom right, which still dim at the ends. New `up` and `down` icons in `src/ui/icons.ts`. docs/UX.md updated.

**Verified:** in the iPad simulator, the first page shows nine categories with ▲ dimmed and ▼ active at the bottom right. Paging down by swipe or ▼ was not tried (no tap tool here). Typecheck ok, lint ok, tests below.

**Open:** owner to confirm removing the 37 near-duplicate birds (list in the conversation, 2026-11-27); nothing was removed yet.

## 2026-11-27: Color by Number, 6 Birds pictures (55 in all)

**Changed:** six Birds pages added to `content/numbers.json` with `npm run lcw -- number add`: Mama Duck, Flamingo Love, Mother Hen, Flower Birdie, Kissing Doves and Sleepy Lovebirds (4–6 paints each, background last). Beaks, feet, cheeks, the flamingos' legs and bow, and the open mouths are too small for a number and are preset. None of the six is on the near-duplicate removal list.

**Verified:** each item passed validation on `number add`; `number validate` 55/55; reference fills rendered and checked by eye. Typecheck ok, lint ok, 1178/1178 tests.

**Known:** the right flamingo's thin standing leg is not a colourable part of the page, so it stays white (same as in free colouring).

## 2026-11-28: Home sneak-peek tiles

**Changed:** Home's three buttons are now picture tiles in a row that show a sneak peek of each activity, after the owner's reference (Fun Paint / Color Fill / Number Paint tiles). A first try with bright Toy Box tiles and drawn icons (palette, dotted A, 1 2 3) was rejected by the owner ("too bright", "icons look bad", the 1 2 3 wrong for Color by Number, no bottom lip), so:
- **Color** (pastel pink): the pink Unicorn with Wings fully coloured (first Flower Birdie, but two bird covers sat side by side; then the Winged Unicorn, whose far eye sits half off its face and reads as a smudge at tile size) (the Color by Number item's reference colours).
- **Trace** (pastel sky blue): the trace A with its first stroke and half the second traced, the rest still dots.
- **Color by Number** (pastel lilac): Mama Duck coloured in except the two ducklings and their wings, which are white with their numbers showing. `NumberLabels` takes an optional `grow` so the numbers read at tile size (1.8×).
The tiles have no lip; they shrink a little when pressed. The tile icons from the first try were removed again. `src/features/home/HomeTiles.tsx`; docs/UX.md updated.

**Verified:** screenshots in the iPad Pro 13" simulator; all three previews draw, the numbers are readable, the label fits. Tile taps were not tried (no tap tool); the routes are unchanged. Typecheck ok, lint ok, 1178/1178 tests.

## 2026-11-28: Magic Reveal and Dot to Dot

**Changed:** two new activities, each with a home tile (Home now has five tiles in one row, sized to the screen), a picture list and a screen. Both use the Color by Number pictures' colours, so no new artwork.
- **Magic Reveal** (`/reveal`, `src/features/reveal/`, engine `src/engine/reveal/reveal.ts`): every Color by Number picture (55) starts as a blank colouring page (white, with its lines and locked ink and eye parts); rubbing reveals its colours with soft edges. Progress is counted on a 32-unit grid over the drawing only; at 85% the cover fades, confetti plays and a check goes back. `Outline` is now exported from `PageArtwork` for the cover.
- **Dot to Dot** (`/dots`, `src/features/dots/`, engine `src/engine/dots/dots.ts`): new content file `content/dots.json` (schema `src/content/schema/dots.ts`, checks `validateDotsItem`) written by the new `npm run lcw -- dots add <numberItemId> [count] | redo | validate`. The tool samples the picture on a 4-unit grid, closes gaps between parts, fills holes, keeps the biggest piece, traces its edge, and cuts it to the dots that matter most (Visvalingam), at least 70 units apart. 20 pictures with simple outlines were chosen by eye from a preview of all 55 (pictures with sea or ground under them, and spiky ones like the crab and factory, trace badly). Join by drag or tap within 52 units; the picture fades in on closing; "Color it!" opens its page.
- Home peeks: a rocket with a rubbed band of colour; the Christmas tree's dots half joined over a ghost of the tree.

**Verified:** engine tests (silhouette direction and corners, dot joining by drag, tap and fast swipe, never skipping, number placement; reveal cells, rubbing, finish), content tests (each of the 20 Dot to Dot items valid against its page and finishable by dragging dot to dot); typecheck ok, lint ok, 1230/1230 tests. In the iPad Pro 13" simulator, by screenshot: Home with five tiles; both picture lists; the Dot to Dot start (dots, numbers, pulsing next dot); the Magic Reveal blank page; and, with temporary starting states (removed again), a part-rubbed reveal, the finished reveal and the finished Dot to Dot. **Not tried:** real finger rubbing and dragging (no touch tool in the simulator here); the gestures are the same as Trace and Color's.

**Fixed on the way:** the reveal cover first hid the lines of every picture: most pages draw their line work as locked ink parts, not as an outline, so the cover now draws locked parts too. Dot to Dot numbers at the page's top and bottom edge were cut off; the canvas has a 50-unit margin. The finished Dot to Dot picture is shown without its background colour, which stopped short of the margin like a box.

**Known / stubbed:** neither activity saved progress at first; added the same day (next entry).

## 2026-11-28: Saving and checks for Magic Reveal and Dot to Dot; Home in two rows

**Changed:**
- **Saving.** New table `activity_progress` (migration 3; the artwork table's `kind` check cannot be widened without rebuilding it), one row per activity and item: item version, state JSON, `completed` (never cleared once set, as with tracing), updated time. `src/persistence/activityRepository.ts`. Magic Reveal saves its rubs (points thinned to 6 units apart and rounded) and replays them on reopening (`replay` in the reveal engine); a finished one saves as finished with no rubs and reopens finished. Dot to Dot saves how many dots are joined. Progress saved for another version of an item is dropped, its check kept. Both screens save 600 ms after the finger stops, straight away on finishing, and when leaving or going to the background (`src/features/activityProgress.ts`); touches wait for the restore.
- **Checks.** Both picture lists show a check on finished pictures; a started Dot to Dot card shows its joined lines.
- **Home.** Back to two rows (owner): Color, Trace, Color by Number on top at the original 320-point tiles; Magic Reveal and Dot to Dot centred under them. Tiles shrink only if the screen is too short for two rows (about 300 points on the 10.2" iPad, 315 on the 11"); worked out from the screen size, only the 13" seen.

**Verified:** repository tests (save and read back, rounding, finished kept when played again, other version's progress dropped with the check kept, per-activity listing, unreadable state) and a replay test; the migration test lists the new table; typecheck ok, lint ok, 1236/1236 tests. In the iPad Pro 13" simulator: Home in two rows at full size. The owner's own games in the simulator (Dot to Dot Earth and Hot Air Balloon, Magic Reveal Shaggy Cow, played to the end by touch) were saved as finished and show their checks in the lists, and Earth reopens finished with "Color it!". Test rows written into the simulator's database (removed again afterwards) showed a half-joined rocket card and a part-rubbed puppy restored with its rubs.

## 2026-11-28: Magic Reveal's own pictures; Dot to Dot saves only finished pictures

**Changed:**
- **Magic Reveal pictures** (owner: the list showed the colours, "no fun", and the pictures were Color by Number's). New content file `content/reveal.json` (schema `src/content/schema/reveal.ts`, check `validateRevealItem`, loader `src/content/reveal.ts`): 24 pictures, one or two per theme (hamster, bunny, sunflower, tulip, butterfly, ladybug, bumblebee, house, castle, lighthouse, two dinosaurs, cupcake, donut, watermelon, witch ghost, wizard frog, bat monster, clownfish, turtle, squid, alien, UFO, unicorn), with a colour picked for every part from letter-labelled sheets (space pictures on a night sky). Birds left out while the near-duplicate removal is pending. The list shows each picture blank until it is finished, then in colour with a check. Home's peek is now the clownfish. `revealFills` in the reveal engine.
- **Dot to Dot saving** (owner): only a finished picture is saved; it reopens as the coloured picture with a check (new, beside "Color it!") and its card shows the dots joined with a check. An unfinished one is not saved and starts fresh.

**Verified:** content tests (each of the 24 colours every colourable part of its page and nothing else; no page shared with Color by Number; unique ids and pages); all 24 rendered in colour and checked by eye; typecheck ok, lint ok, 1263/1263 tests. Simulator screenshots: Home with the clownfish peek; the Magic Reveal list of blank pages.

**Known:** Magic Reveal rows saved earlier for Color by Number ids (e.g. the owner's finished Shaggy Cow in the simulator) no longer match any picture and are ignored.

## 2026-11-28: Magic Reveal finishes at 95%, no white side strips

**Changed:** Magic Reveal now finishes when 95% of the drawing is uncovered (was 85%; owner: it finished when they felt 70–80% done). The page is 4:3 and the card wider, which left white strips beside the page; the picture's background colour now runs to the card's edges (PageArtwork `backgroundFrame`) and the white cover does too (`RevealCover` takes a `frame`, its lines stay clipped to the page), so rubbing a side shows the background like anywhere else.

**Verified:** reveal engine tests still pass at 95% (three sweeps across a shape still finish it); typecheck ok, lint ok, 1263/1263 tests. Simulator screenshots with a temporary starting rub (removed again): the sunflower part-rubbed, with a rub down the left margin showing sky to the card's edge; the owner's finished Hamster coloured edge to edge.

## 2026-11-28: Dot to Dot list shows finished pictures in colour

**Changed:** a finished Dot to Dot card in the list now shows the final picture in colour with its check (owner), instead of the joined dots. Unfinished ones show the dots over a ghost of the picture. Saving was already finished-only and the finished screen already showed the coloured picture with a check and "Color it!".

**Verified:** simulator screenshots: the list with the owner's three finished pictures (Earth, Hot Air Balloon, Little Alien) in colour with checks; finished Earth reopening coloured with the check and "Color it!". The database holds rows only for those three finished pictures. Typecheck ok, lint ok, 1263/1263 tests.

## 2026-11-28: Smaller dots on Dot to Dot previews

**Changed:** the dots on the Home tile and the Dot to Dot list cards are 55% of their old size (owner), so the numbers and the picture's ghost stand out. `DotsLayer` takes a `dotScale`; the game screen keeps full-size dots.

**Verified:** simulator screenshots of Home and the Dot to Dot list; typecheck ok, lint ok, 1263/1263 tests.

## 2026-11-29: 16 more Dot to Dot pictures (36 in all)

**Changed:** added with `npm run lcw -- dots add` from Color by Number pictures not used yet (their colours show at the end): wreath, Uranus, warehouse (6 dots), shield bug (9), little crest dino, caterpillar, fruit tart, Christmas pudding, ghost kitty, grumpy fluff, sleepy T. rex, betta, flower birdie, unicorn with wings, party puppy, winged unicorn (12–14 dots each otherwise). Each was previewed with its outline joined and kept because it reads as its picture. Left out: pictures with sea or ground under them (sailboat, speedboat, snowmobile) and spiky outlines (crab, factory).

**Verified:** `dots validate` 36/36; content tests (each valid against its page and finishable by dragging dot to dot); typecheck ok, lint ok, 1295/1295 tests; the Dot to Dot list in the simulator.

## 2026-11-29: 21 more Magic Reveal pictures (45 in all); pictures hidden under a blur

**Changed:**
- **Hidden.** The cover no longer shows the picture's lines sharp: they are a faint (35%) blurred shadow (blur 14 page units on the page, 40 on the list's small cards so the shrunken shadow doesn't give the picture away). Rubbing shows the picture sharp and in colour. `RevealCover` draws the ghost lines inside its cover layer, so a rub clears them with the white; `blur` prop for cards. The list shows unfinished pictures as the cover; finished ones in colour with a check.
- **Pictures.** 21 more in content/reveal.json with colours picked for every part: elephant, raccoon, monkey, lamb, daisy, daffodil, dragonfly, moth (night sky), baby dino, long-neck dino, pancakes, cake slice, bubble tea, bat kitty, cauldron, fluffy monster, goldfish, sea snail, moon (night), teddy UFO (night), fire station. Still no birds while the near-duplicate removal is pending, and none of Color by Number's.

**Verified:** all 21 rendered in colour and checked by eye; content tests (every part of each page coloured, none shared with Color by Number); typecheck ok, lint ok, 1316/1316 tests. Simulator screenshots: a part-rubbed ladybug (blurred shadow, sharp colour where rubbed; temporary starting rub removed again) and the list with blurred cards and the owner's finished ones in colour.

## 2026-11-29: Birds near-duplicates removed (93 → 56)

**Changed:** the owner confirmed removing the 37 near-duplicate Birds pages (each a close version of a kept one, e.g. budgie-buddies → parrot-pals kept, farm-goose → apron-goose kept): their page JSON, generated SVGs (`art/svg/birds/bird-*.svg`), entries in `tools/birds/generate.ts` (so regenerating does not bring them back) and rows in art/PROVENANCE.md. The source pack files (`art/svg/birds/pack/`) are kept. None was used by Color by Number, Dot to Dot, Magic Reveal or as a theme cover. Removed: bird-budgie-buddies, bird-farm-goose, bird-puddle-duckling, bird-hen-parade, bird-blossom-bird, bird-owl-wizard, bird-sleepy-twins, bird-cuddle-doves, bird-little-wizard-owl, bird-owl-friends, bird-moon-perch-owl, bird-waving-chick, bird-parrot-buddies, bird-halo-chick, bird-budgie-cuddle, bird-flying-angel, bird-tutu-swan, bird-mushroom-chick, bird-kissy-birds, bird-smiley-hug, bird-sleepy-pals, bird-big-hug, bird-flamingo-heart, bird-dozing-doves, bird-bonnet-sleeper, bird-kissing-birds, bird-hen-and-chicks-2, bird-cosy-bonnet, bird-praying-angel, bird-duck-walk, bird-worm-snack, bird-duckling-crew, bird-nest-watch, bird-cozy-hen, bird-heart-apron-goose, bird-nest-cuddle, bird-swan-ballet.

**Verified:** `page validate` 696/696; index rebuilt (696 pages); typecheck ok, lint ok, 1279/1279 tests (37 fewer per-page tests). Saved colourings of removed pages, if any, are no longer reachable from the catalog.

## 2026-11-29: Shadow Match, Memory Pairs and Picture Puzzle; Home with eight tiles

**Changed:**
- **Three picture games** (owner: "lets do top 3 picks"), all using the Color by Number pictures in their colours (`src/features/games/pictures.ts`; Magic Reveal's pictures are kept out so they stay a surprise). Pure logic with tests in `src/engine/games/games.ts` (shuffle/pick, drop targets, Shadow Match rounds, Memory dealing/flipping/settling, puzzle cells and snapping). A shared `Draggable` card (`src/features/games/Draggable.tsx`) follows the finger and glides home or back; `PictureView` / `ShadowView` draw a picture in colour or as a one-colour shadow.
  - **Shadow Match** (`/shadow`): three shadows over three pictures in another order; drag each onto its shadow. Pictures from the Dot to Dot set (clear outlines).
  - **Memory Pairs** (`/pairs`): four pairs face down; cards turn over with a narrow-and-widen flip; a wrong pair turns back after 1.1 s.
  - **Picture Puzzle** (`/puzzle` list, `/puzzle/[itemId]`): 4, 6 or 9 rectangular pieces beside a board with a faint ghost of the picture; near enough snaps home. Finished puzzles are saved (`activity_progress`, activity `puzzle`, finished only) and ticked in the list.
- **Home** now has eight tiles in two rows of four, sized to the screen (about 280 points on the 13" iPad); new pastels aqua, lemon and lime; peeks for the games in `src/features/home/GamePeeks.tsx` (a rocket's shadow beside the rocket, a puppy puzzle with a piece sliding out, two matching balloon cards and two face down).

**Verified:** engine tests (9) and a repository test for finished puzzles; typecheck ok, lint ok, 1289/1289 tests. Simulator screenshots: Home with eight tiles; Shadow Match round (shadows over shuffled pictures); Memory Pairs dealt face down; the puzzle list; a 4-piece puzzle with the pieces side by side next to the board. Fixed on the way: puzzle pieces first piled into one overlapping column (the board now takes 52% of the width), and the star on card backs was small. **Not tried:** dragging and flipping by touch (no touch tool here); finishing a round, a pair set or a puzzle in the app.

**Known:** Shadow Match and Memory Pairs rounds are random and not saved (no list, so no checks).

## 2026-11-29: Checked on the iPad mini simulator

**Verified:** the current build installed on the iPad mini (A17 Pro) simulator (1133 × 744 points, the shortest iPad screen) and every mode opened by link and screenshotted: Home (eight tiles in two rows), theme picker, a theme's pictures, a colouring page, Trace set list and a letter, Color by Number list and screen, Magic Reveal list and screen, Dot to Dot list and screen, Shadow Match, Memory Pairs, Puzzle list and a 4-piece puzzle. Everything fits, nothing overlaps or is cut off; no layout changes were needed. **Not tried:** playing by touch on the mini; the 10.2" iPad (1080 points wide) has no simulator installed here.

## 2026-11-29: Picture Puzzle gets its own pictures

**Changed:** Picture Puzzle no longer reuses the Color by Number pictures (owner: the two lists looked the same). New `content/puzzle.json` (same shape and checks as Magic Reveal's items; loader `src/content/puzzle.ts`, `puzzlePicture` / `puzzlePool` in `src/features/games/pictures.ts`): 24 pictures with colours picked for every part: pig with cupcake, cowboy pig, dotty sunflower, honeybee, train station, reindeer, bear with scarf, dump truck, two dinosaurs, ice-cream cup, broccoli, spider, mummy, one-eyed monster, horned fluff monster, starfish, seahorse, angelfish, rocket and planet-with-rocket (night sky), unicorn, school bus, tractor. None shared with Color by Number or Magic Reveal (tested). Home's Puzzle peek is now the pig with cupcake. Shadow Match and Memory Pairs still use the Color by Number pictures (random rounds, no list). Puzzles finished before this were saved under Color by Number ids and are ignored.

**Verified:** all 24 rendered in colour and checked by eye (the tractor's ground and back tyre fixed); content tests (every part coloured, no shared pages, unique ids); typecheck ok, lint ok, 1316/1316 tests. Simulator: Home peek, the new puzzle list, the tractor puzzle.

## 2026-11-29: Puzzle pieces packed beside the board

**Fixed:** the waiting puzzle pieces were spread to the very top and bottom of the space, leaving an empty band between rows (owner report), and on the iPad mini they fell into one overlapping column. They now sit in a tidy block with 12-point gaps, centred beside the board; the board is at most half the width, so the block is always at least two pieces wide. Pieces only overlap if there isn't room.

**Verified:** 4-piece Tractor puzzle screenshotted on the iPad mini and the 13" simulators (2 × 2 block, even gaps, no empty band); typecheck ok, lint ok, 1316/1316 tests. The 6- and 9-piece layouts were not screenshotted (the piece count is chosen in the app, not by link).

## 2026-11-29: Trace traces pictures instead of letters

**Changed:** owner decision: replace the letter, number and shape tracing with tracing round pictures. New set `pictures` in content/trace.json: 25 pictures not used by any other mode (highland cow, donut, fruit tart, cake slice, snack stick, firefly, koi, butterflyfish, grouper, guppy, two monsters, broom ghost, vampire, mummy, witch, reindeer, gingerbread chef, three dinosaurs, alien UFO, full moon, one-eyed alien, shop). Each outline is the picture's silhouette (from the Dot to Dot engine), cut to 120 points, smoothed (Chaikin, `src/engine/tracing/pictureStrokes.ts`) and split into 3–4 strokes of equal length, clockwise from the top; written by the new `npm run lcw -- trace add <pageId...> | redo` (tools/lcw/trace.ts). `validateTrace` lets a picture's strokes run along its outer ink (within 24 units of any part) instead of inside a colourable part. On the screen the picture is faint (30%) until traced, then full; "Color it!" opens it. `/trace` is now the picture list; the letter sets stay at `/trace/set/...`, unlinked; their content and pages are unchanged. Home's Trace peek is a half-traced dinosaur. `tools/tracing/generate.ts` keeps picture items when it rewrites content/trace.json.

**Verified:** stroke helper tests (equal joined strokes all the way round, smoothing, stroke counts); every one of the 25 passes `validateTrace` against its page and can be finished by a wobbling finger (existing traces test); outlines previewed by eye before choosing (pictures with spindly legs, very thin bodies or grey fills left out); typecheck ok, lint ok, 1370/1370 tests. Simulator: Home peek, the picture list, the Spotty Long Neck trace screen (faint picture, dotted outline, lead arrow). **Not tried:** tracing a picture by finger here.

**Note for the owner:** letter and number tracing was the "learning" feature added after the App Store 4.3 rejection (2026-11-14). It is hidden, not removed, so it can come back as a set if App Review asks.

## 2026-11-29: Picture tracing restyled

**Changed:** owner: tracing looked bad, too thick, with the old finish. Round a picture the crayon line is now 16 page units (was 44, sized for chunky letters), the dots 9 units every 22 (were 16 every 34), and the lead dot 22 with its arrow scaled to match (was 34); letters keep the old look (`traceLook` in TraceInk). The faint picture now fades in over 0.9 s when the outline is done. The finish matches the newer activities: confetti (was a star shower) and a big check back to the list beside "Color it!".

**Verified:** simulator screenshots with two temporary saved tracings (removed again afterwards): Spotty Long Neck part-traced (fine pink line, small dots, small lead arrow) and Little Vampire finished (full picture, check and "Color it!"); typecheck ok, lint ok, 1370/1370 tests. The confetti and fade were not seen (they play on finishing by finger).

## 2026-11-29: Finish buttons below the drawing (Trace, Dot to Dot)

**Changed:** on finishing, the check and "Color it!" sat over the bottom right of the canvas and covered the picture (owner). They now appear in a row under the drawing card; the card gets a little shorter and the picture refits above them. Same change in Dot to Dot, which had the same overlap.

**Verified:** simulator screenshots: Little Vampire traced (a temporary saved tracing, removed again) and the owner's finished Dot to Dot Earth, both with the buttons under the card and nothing covered; typecheck ok, lint ok, 1370/1370 tests.

## 2026-11-29: "Color it!" in the top bar, check inside the canvas (Trace, Dot to Dot)

**Changed:** owner: on finishing, "Color it!" now appears in the top bar beside the start-over button (top-bar height, 88 points), and the check sits inside the canvas at the bottom right (96 points). The title is centred on its own so the wider right side doesn't push it off centre. Replaces the row under the canvas from earlier today.

**Verified:** simulator screenshots: Little Vampire traced (temporary saved tracing, removed again), the owner's finished Dot to Dot Earth, and an unfinished trace (no "Color it!" or check, title centred); typecheck ok, lint ok, 1370/1370 tests.

## 2026-11-29: Theme picker as a plain scrolling grid

**Changed:** owner: the theme picker loses its ▲ ▼ buttons and paging and matches the other pickers: a scrolling grid of cards 27% wide, 4:3, three across, each with its cover and name pill (NEW badges and the child's colouring on covers kept). New `src/features/catalog/CatalogGrid.tsx`; `CatalogPager.tsx`, `paging.ts` and its test, and the `up` / `down` icons are no longer used (left in place, to remove with the owner's OK).

**Verified:** simulator screenshots on the 13" iPad and the iPad mini (three across, scrolls to the remaining themes); typecheck ok, lint ok, 1370/1370 tests.

## 2026-11-29: Pickers show there is more to scroll

**Changed:** owner: on the 13" iPad the 3 × 3 theme picker looked complete, so children might not find the rest. All seven pickers now use one grid, `src/ui/PickerGrid.tsx`: three across at the usual width, cards 4:3 but flatter on a tall screen (to 1.8:1) so about a third of the next row always shows at the bottom; on opening, a grid with more below glides down 70 points and back once (not with Reduce Motion). A first try sized cards by height alone and fitted four or five across with tiny, cut-off theme names on the iPad mini; dropped. A first nudge stayed scrolled down when the cards' layout settled mid-nudge; now it always returns to the top.

**Verified:** simulator screenshots on the 13" iPad (themes, Animals, Color by Number, Puzzle: three across, next row peeking, back at the top after the nudge) and the iPad mini (themes, Animals); typecheck ok, lint ok, 1370/1370 tests. The nudge's motion itself was not watched (only its end state).

## 2026-11-29: App Store screenshots and preview video remade

**Changed:** the store media now show the eight-activity app (the old set showed colouring only).
- **Screenshots** (`store/ios/ipad-13/`, 2752 × 2064, 10): 8 activities in one app (Home), Tap to color, A huge picture library (catalog, every cover coloured), Color by number, Magic reveal, Dot to dot, Trace then color, Picture puzzles, Memory & matching, Made for ages 2 to 5 (badges). Real simulator screens; states written into the simulator database (marked, removed afterwards) or started with a new development-only `?demo=<n>` link option (`src/features/games/demo.ts`: dots joined, puzzle pieces placed, memory pairs found; ignored in release builds). Captions in `tools/store/compose.py`. Old set in `store/ios/retired/2026-11-23/`.
- **Preview video** (`store/ios/app-preview/`, 29.3 s, 1600 × 1200, 30 fps, lullaby music): Home → theme picker → colouring with rainbow and pattern paints → Magic Reveal → Dot to Dot → Puzzle → Memory, one real take driven by the new `tools/store/tap.swift` (taps and drags into the Simulator window) and `tools/store/take.sh`, cut with `tools/store/preview.swift` (now joins several stretches, and `PREVIEW_TURN=left` for a simulator turned the other way).
- docs/ASO.md screenshot table, video section and how-to updated.

**Verified:** every screenshot and video stretch looked at; the video checked frame by frame every 2 s (right way up, each activity finishing). The seeded and recorded progress was removed from the simulator afterwards (the owner's own games left as they were). Typecheck ok, lint ok, 1370/1370 tests.

## 2026-11-29: Three storyboarded App Store preview videos

**Changed:** owner: the first remade video was "jagged, looks stuck, too fast, and no one will understand it". After choosing from three storyboards, it is replaced by three previews (`store/ios/app-preview/`), each under 30 s:
1. `1-color`: one picture, start to finish (Home → theme picker → the Winged Unicorn coloured tap by tap → confetti → kept in the Unicorns grid). This one autoplays in search, so it tells one simple story.
2. `2-activities`: Color by Number, Magic Reveal, Dot to Dot and Trace, each played to the end.
3. `3-games`: Picture Puzzle, Memory Pairs, Shadow Match, then "Pay once. Everything included" over the themes.

Each shows the app in a rounded frame on the sunny background with a caption above it, crossfades between shots, and an end card. The music is a new original bouncy marimba tune composed in code (`tools/store/bouncy.py`) cut to each video's length.

**Why the first one stuttered:** it was recorded from a debug build (JavaScript from the dev server), and on the 13" simulator, which at 2752 × 2064 can't keep up with Skia's confetti (pauses of 0.3–0.4 s). Now recorded from a Release build on an iPad (9th generation) simulator (4:3, 40% fewer pixels; confetti at 60 fps or more apart from a 0.25 s hitch when it first loads). `preview story` blends across short recorder gaps instead of holding a frame.

**New tools** (`tools/store/`):
- `story.py`: storyboards, captions, end card, plan.
- `preview.swift`: new `story` (frame, captions, crossfades, end card, gap blending) and `motion` (finds stuck stretches without writing images) commands.
- `tap.swift`: eased finger-like drags; `SIM_DEVICE` for other simulators.
- `take-1.sh`, `take-2.sh`: scripted takes.
- `take-3.py`: plays the shuffled games by reading the screen.

The first single video and its lullaby moved to `store/ios/retired/2026-11-29/`. `take.sh` and `find.py` (the first video's take) are superseded, left in place to remove with the owner's OK. docs/ASO.md video section and re-shoot steps rewritten.

**Verified:**
- The owner watched video 1 (after the confetti fix) and all three ("I am happy").
- Each checked with `preview motion` (no stuck stretch where something should move) and stills every 2 s.
- Lengths 29.8, 29.8 and 29.2 s at 1600 × 1200.

**Next:** upload the three videos in order with the screenshots, a new TestFlight build, then resubmit.

## 2026-12-01: Music theme, in every activity

**Changed:** owner: a new Music theme from 30 potrace-traced SVGs (`~/Desktop/Little Color World/music/`), converted by the new `tools/music/generate.ts` (same as Buildings: no background, big and centred, every closed shape a part). Page ids `music-<name>`; theme order 17, cover the Drum. Music pictures added to each activity:
- Color by Number (and so Memory Pairs): Drum, Maracas, Microphone, Headphones, Radio, Bell, Music Note. Thin parts (drumsticks, radio grille lines, microphone bands) are pre-coloured, because they're too small for a number.
- Dot to Dot (and so Shadow Match): Bell, Music Note, Microphone.
- Magic Reveal: Tambourine, Record, Piano. Picture Puzzle: Xylophone, Cassette, Record Player (each keeps its own pictures).
- Trace: Saxophone, Lyre, Speaker.

**Verified:** every page imports with 0 errors and 0 warnings, and a debug contact sheet shows no gaps. Simulator screenshots of the theme picker, Drum (Color by Number), Tambourine (Magic Reveal), Xylophone (Puzzle), Bell (Dot to Dot) and Saxophone (Trace). Typecheck ok, lint ok, 1425/1425 tests.

**Known:** the note heads in Sheet Music and Music Folder stay white (not colourable). Owner has permission to use the pack (2026-12-01); seller and permission text still to file (art/PROVENANCE.md).

## 2026-12-01: School theme, in every activity

**Changed:** owner: a new School theme from 37 potrace-traced SVGs (`~/Desktop/Little Color World/school/`), converted by `tools/school/generate.ts` (same as Music). Page ids are `school-<name>`; the theme is order 18 with the Backpack as cover. School pictures added to each activity:
- Color by Number (and so Memory Pairs): Backpack, Crayon, Glue, Paint Palette, Lunchbox, Magnifying Glass, Paintbrush.
- Dot to Dot (and so Shadow Match): Crayon, Glue, Magnifying Glass.
- Magic Reveal: School Bus, Clock, Flask.
- Picture Puzzle: Microscope, Laptop, Tape.
- Trace: Pencil, Scissors, Water Bottle.

**Verified:** all 37 pages import with 0 errors and 0 warnings, and a debug contact sheet shows no gaps. Simulator screenshots of the theme picker, Paint Palette (Color by Number), Clock (Magic Reveal), Microscope (Puzzle), Magnifying Glass (Dot to Dot) and Scissors (Trace). Typecheck ok, lint ok, 1487/1487 tests.

**Known:** owner has permission to use the pack (2026-12-01); seller and permission text still to file (art/PROVENANCE.md).

## 2026-12-01: Baby Clothes theme, in every activity

**Changed:** owner: a new Baby Clothes theme from 30 potrace-traced SVGs (`~/Desktop/Little Color World/Baby Clothes/`), converted by `tools/baby-clothes/generate.ts` (same as Music and School). Page ids are `clothes-<name>`; the theme id is `baby-clothes`, order 19, with the Onesie as cover. Baby Clothes pictures added to each activity:
- Color by Number (and so Memory Pairs): Dress, Beanie, Sun Hat, Headband, Bow Tie, Mittens, Booties.
- Dot to Dot (and so Shadow Match): Dress, Beanie, Sun Hat.
- Magic Reveal: Tutu, Onesie, Raincoat.
- Picture Puzzle: Hoodie, Cardigan, Shoes.
- Trace: Bib, Pants, Sleep Sack.

**Verified:** all 30 pages import with 0 errors and 0 warnings, and a debug contact sheet shows no gaps. Simulator screenshots of the theme picker, Mittens (Color by Number), Tutu (Magic Reveal), Hoodie (Puzzle), Dress (Dot to Dot) and Bib (Trace). Typecheck ok, lint ok, 1542/1542 tests.

**Known:** owner has permission to use the pack (2026-12-01); seller and permission text still to file (art/PROVENANCE.md).

## 2026-12-02: Website becomes a one-page showcase
`site/index.html` was a support page; it is now the app's home page and still the Support URL:
- **Top of the page:** the hero (icon, rainbow title, "pay once" line, promise pills) and Video 1.
- **The app:** the 8 activities, a sideways gallery of the store screenshots, Videos 2 and 3, and the 18 themes.
- **For parents:** the promises and the for-parents screenshot.
- **Help:** the email button and the FAQ, now folded into expandable sections, at `#help`.
- **Sharing:** Open Graph tags give a preview image when the link is shared.

Media is in `site/media/` (about 19 MB):
- **Videos:** re-encoded to 960x720 H.264 at about 5.7 MB each with the new `tools/store/webvideo.swift`. avconvert's presets stay around 19 MB.
- **Posters:** frames at 22 s, 14 s and 14 s.
- **Screenshots:** 1100 px JPEGs.
- **Loading:** the videos load only when played (`preload="none"`), so the page itself stays light.

**Verified:** headless Chrome screenshots at 1280 px and 500 px (Chrome's narrowest window), with no sideways scroll. The page uses no scripts and no trackers.

**Known:**
- The App Store button reads "Coming soon to the App Store" and is not a link. When the app is live, swap in the link and Apple's official badge; there is a comment in index.html.
- The live site is the separate public repo; copy `site/` over (docs/ASO.md "Support and privacy URLs").
- `privacy.html` must change before shipping the version with the per-launch picture check (decision D7). It still says the app never connects.

## 2026-12-04: A haptic and a sound on every button
Owner request: haptic feedback and sound for all buttons.

**Built:**
- `src/ui/feedback.ts` gives a light haptic plus a soft marimba "tok".
- `src/ui/Tappable.tsx` is a Pressable that gives that feedback on every press.
- Every button now uses it:
  - `ToyButton`, which covers `IconButton`, `BigCard` and every round button
  - `CatalogCard`
  - the home tiles
  - Palette paints and tools
  - the Color by Number paints, reference card and close
  - the puzzle size buttons
  - the memory cards
  - the Snapshot "Open Settings" button
  - the grown-up gate's keys and Cancel
- The Number paints and the Memory cards no longer fire their own light haptic, so there's no double buzz.
- Game moves (fills, strokes, drops, joins) keep their own haptics.

**The sound:**
- A marimba "tok", picked by the owner from seven options after the first bubble pop didn't sound right. Original, made by `tools/sound/tap.py`, so there's no licence to clear. In `assets/sounds/tap-{1,2,3}.wav`, about 31 KB each.
- They play C, E and G in turn, at volume 0.6.
- Silent mode is respected, other audio keeps playing, and nothing plays in the background.

**New dependency:** `expo-audio`, Expo's own, needed to play sound; it has no tracking. The plugin is set with `microphonePermission: false`, `recordAudioAndroid: false` and `enableBackgroundPlayback: false`. After prebuild, Info.plist has neither `NSMicrophoneUsageDescription` nor `UIBackgroundModes`.

**Known:**
- iPads have no Taptic Engine, so on iPad only the sound is felt; the haptic is for future phone builds.
- There's no Parents Area switch to turn sounds off yet, because the Parents Area is still a stub.
- docs/UX.md "Sound and haptics" is updated to match.

## 2026-12-05: A "ta-da" when an activity is finished
Owner request: a sound when an activity is finished, in every mode. The owner picked a marimba ta-da from five options, so it matches the button taps.

**Built:**
- `finishFeedback()` in `src/ui/feedback.ts`: the success haptic plus the ta-da (`assets/sounds/finish.wav`, 1.4 s, about 124 KB, volume 0.8). It is made by `tools/sound/finish.py`, original, so there is no licence to clear.
- It plays at the one finish moment of each of the eight modes, the moment that already fired the success haptic and confetti: Color, Trace, Color by Number, Magic Reveal, Dot to Dot, Shadow Match, Picture Puzzle, Memory Pairs. It never plays on load, undo or redo, which already held for the success haptic.
- Same rules as the taps: silent mode is respected, other audio keeps playing, nothing plays in the background. If audio is unavailable, the activity still finishes normally.

**Verified:** typecheck, lint and tests (new `finishFeedback` tests in `src/ui/feedback.test.ts`). Hearing it in each mode is for the owner to check on the simulator.

**Next:** the Parents Area switch to turn sounds off (still a stub).

## 2026-12-05: No scroll nudge when a picker opens
Owner request: remove the animation that glided a picker grid down and back on opening to show there are more items. Removed from `src/ui/PickerGrid.tsx`, so every picker (themes, a theme's pages, Trace, Color by Number, Magic Reveal, Dot to Dot, Puzzle) now opens still. The third of a row peeking out at the bottom stays as the hint that it scrolls. docs/UX.md updated. Verified with typecheck, lint and tests; the owner to check it on the simulator.

## 2026-12-05: Picker cards no longer shrink after appearing
Owner report: on opening a picker (e.g. Color by Number) the cards appear, then get a little smaller. Cause: `src/ui/Screen.tsx` used the native `SafeAreaView`, which adds the safe-area padding a frame late. The grid first measured 1328x896, then 1328x876, and the cards were resized to the smaller height. Fix: `Screen` now pads with `useSafeAreaInsets()`, known on the first render because Expo Router gives its SafeAreaProvider the window metrics. Same padding as before (safe area + 24, or `bottomPadding`). It applies to every screen.

**Verified:** I logged the grid's size in the simulator. Color by Number, Trace and Puzzle now measure 1328x876 from the first layout, with no second size. Typecheck, lint and tests pass.

## 2026-12-05: Size choices in Memory Pairs and Shadow Match
Owner request: more tile options for Memory Pairs and Shadow Match, as Picture Puzzle has.

**Built:**
- `src/ui/SizePicker.tsx`: the round number buttons, taken out of Picture Puzzle and now shared by all three games.
- Memory Pairs offers 8, 12 or 16 cards (8 to start). `memoryGrid` (src/engine/games/games.ts, tested) picks the full grid that gives the biggest cards.
- Shadow Match offers 3, 4 or 5 pictures (3 to start). The card keys now include the round, so a new round never reuses a card from another spot.
- Picking a size deals a new game at that size. Nothing is saved, as before. The pools are big enough: 76 Pairs pictures, 45 Shadow pictures.

**Verified:** typecheck, lint and tests. Simulator screenshots of Pairs at 8 and 16 cards and Shadow at 3 and 5 (taken by briefly changing the starting size, then changing it back): everything fits, with the buttons in the top bar.

## 2026-12-05: Background music on Home
Owner request: the trailer's music as background music on the home screen.

**Built:**
- `tools/sound/home_music.py` turns the trailer tune (`tools/store/bouncy.py`) into a seamless loop. It is the first 14 bars, rendered twice with only the second pass kept, so the ringing notes and reverb carry over the seam with no fades. Saved as AAC, `assets/sounds/home-music.m4a`: 28.000 s, 442 KB, with the gapless-playback info iOS uses.
- `src/ui/music.ts` plays it while Home is focused (`useFocusEffect` in `src/app/index.tsx`), at volume 0.35. It fades in over 1.2 s and out over 0.4 s when leaving, resumes where it left off, and pauses in the background.
- The audio setup is now shared (`setAppAudioMode` in `src/ui/feedback.ts`): silent mode respected, mixes with other audio, no background audio.
- Original music, so there is no licence to clear.

**Verified:**
- `src/ui/music.test.ts` (3 tests) covers the loop, the fades, pausing and resuming, background and foreground, and no audio. Typecheck, lint and tests pass.
- On the simulator, with temporary logs that are now removed: on Home the player was playing a 28 s file at volume 0.35. On opening Shadow Match it was paused at volume 0. Back on Home it played on from 9.3 s.
- Hearing it, and the loop seam, is for the owner.

**Known:** it mixes with other audio, so if a parent is playing their own music, both play. There is no in-app off switch yet (Parents Area stub). The silent switch turns it off.

## 2026-12-05: Music on every menu, and a music button
The owner agreed: the music plays on the menus but not in activities, and a button turns it off.

**Built:**
- `src/ui/music.ts` now counts the menu screens on show (`holdMenuMusic`). A screen letting go waits 300 ms, so the next menu takes over without a dip.
- `useMenuMusic()` is on Home and all 8 picker routes. It loads the saved choice on first use; nothing plays until then.
- `MusicButton` sits top right on Home. It is purple with notes when on, white with the notes crossed out when off. It changes only the music and is saved in `preferences` (new `src/persistence/preferencesRepository.ts`, using the table that already existed).
- New `music` and `musicOff` icons in `src/ui/icons.ts`.

**Verified:**
- Tests: `src/ui/music.test.ts` (5) and `preferencesRepository.test.ts` (1). Typecheck, lint and the full suite pass.
- Simulator, with temporary fade logs since removed, on Home → Color by Number list → a picture → back → themes → Home: one fade in at the start, a fade out only on entering the picture, a fade in back in the list (continuing from 6.4 s), and nothing between menus.
- With `music=off` written to the simulator's database and the app relaunched: the off button shows and no music starts. Set back to on afterwards.
- Screenshot: the button sits inside the safe area, top right.

## 2026-12-05: Settings for grown-ups, behind a themed parental gate

**What changed:**
- Home has a teal six-tooth gear in the top-right corner, with the music button beside it. It opens the parental gate, now redesigned in the Sunny Meadow style (cream card with a sand lip, lock badge, the sum with answer boxes, a 3-column keypad of toy keys, a shake on a wrong answer, a round ✕). The camera sheet's "Open Settings" uses the same gate.
- Passing it opens Settings (`/parents`, replacing the "Coming soon" placeholder): **Music** and **Button sounds** switches, saved on the device, and **Write a review**, which opens the App Store's review page.
- Button sounds off silences the taps and the ta-da (`setSoundsOn` in `src/ui/feedback.ts`); haptics stay.
- Both choices load once at launch (`src/features/settings/loadSettings.ts`), replacing the music-only load in `useMenuMusic`.
- `APP_STORE_ID` (`src/features/settings/storeLinks.ts`) is 6830079007 (owner 2026-12-05). The review page opens once the app is live.

**How verified:** typecheck, lint, 47 suites and 1557 tests pass (new: the sounds switch in feedback, the sounds preference, the review URL). On the iPad simulator: the gear on Home, the gate (shown by temporarily opening it on launch, since the simulator could not be tapped from here) and the Settings screen by deep link all look right. Not yet checked by hand: entering the answer, the switches and the shake.

**Next:** the owner to try the gate and switches on the simulator.

## 2026-12-06: The app in nine languages, and localised store listings

**What changed:**
- `src/i18n`: every word the app shows or reads out, in U.S. English, U.K. English ("colour"), Spanish, German, French, Portuguese (Brazil), Japanese, Korean and Traditional Chinese. Screens use `S.…` instead of literals, in about 30 files. The language is picked once at launch from iOS's AppleLanguages (`pickLanguage`), with no new dependency. Theme names are translated. Picture names stay English, and other languages show the theme name as an activity's heading (docs/UX.md "Languages").
- The parental gate takes a whole translated `prompt` line instead of a `purpose` fragment.
- `app.json` `locales` + `assets/locales/<lang>.json`: the Photos permission text in each language. This also gives iOS the `.lproj` folders behind the App Store's Languages line and the per-app language setting. `npx expo prebuild --platform ios` creates all eight `.lproj` folders with the translated text (checked). The app on the simulator has not been rebuilt with them yet (`npx expo run:ios`), so the per-app language setting is not yet checked on a device.
- `tools/store/listings.py` → `docs/ASO_LOCALIZED.md`: name, subtitle, keywords, promotional text, description, What's New and the ten screenshot headlines for English (U.K.), English (Australia), Spanish (Mexico), German, French, Portuguese (Brazil), Japanese, Korean and Traditional Chinese, with every App Store limit checked (keywords counted in bytes).
- **All translations are drafts by Claude.** None is checked by a native speaker yet.

**How verified:** typecheck, lint, 49 suites and 1603 tests pass. New tests check that every language has every phrase, fills in its numbers and names, and names every theme, plus the language picking (regions, scripts, skipped languages). On the iPad simulator, launched with `-AppleLanguages (de)` and `(ja)`: Home, the theme picker, Settings and a colouring page all show the translated text and fit (the German tile labels shrink a little; the Japanese review title wraps to two lines). Then relaunched in English.

**Next:** a native speaker checks each language (app and listing); rebuild the native app to check the locales; translated screenshots for Spanish, German and Japanese first; remake English screenshot 3 ("15 themes" → 18).

## 2026-12-06: App Store screenshots in every language

**What changed:**
- All ten iPad 13" screenshots were retaken in nine sets: English (U.S.), English (U.K.), Spanish (Mexico), German, French, Portuguese (Brazil), Japanese, Korean and Traditional Chinese, each with the app running in that language (`store/ios/ipad-13/` and `store/ios/ipad-13-<code>/`).
- `compose.py` takes a language, reads its headlines from `listings.py` (stars mark the accent-coloured words), uses Hiragino and Apple SD Gothic for Japanese, Korean and Chinese, and shrinks long headlines to fit.
- New `tools/store/shots.sh` does the whole capture in one run and restores the simulator's database afterwards. `colors.json` drops pictures that no longer exist and colours the new covers: pumpkin, butterfly, clownfish, rocket, donut, daisy.
- English: screenshot 3 now says 18 themes, Home shows the music and Settings buttons, and the 2026-11-29 set is in `store/ios/retired/2026-12-06/`.

**How verified:** all nine sets were looked at as contact sheets. Every image is 2752 × 2064 and every set has ten. Fixes made along the way:
- Screenshot 6 was redone with the Christmas tree, dots 1–8 joined, as in the original.
- The Japanese badges now split at "・".
- The simulator database was backed up before seeding and restored afterwards.

**Next:** native-speaker checks, which now cover the headlines in the screenshots too. Then upload with the next version.

## 2026-12-07: Parental gate asks a sum instead of a multiplication

**What changed:** owner request: simple addition or subtraction instead of multiplication. `makeGateQuestion` (src/engine/parentalGate.ts) now asks a two-digit sum that always carries (47 + 28) or a difference that always borrows (63 − 19), with two-digit answers, so it stays easy for grown-ups and beyond preschoolers (Kids Category guideline 1.3). VoiceOver reads it in every language ("plus"/"minus", "más"/"menos", たす/ひく…).

**How verified:** typecheck and lint pass. The tests (2,000 random questions) check: both kinds of question appear, the sum always carries or the difference always borrows, every answer has two digits, the number range holds at its extremes, and every language reads the sign. On the simulator the gate showed "82 − 63 =" with two answer boxes. I could not type an answer there (no tap tool); the owner to try it.

## 2026-12-07: Delete key on the gate's keypad

**What changed:** owner request. The gate's keypad has a delete key to the right of 0, with a new `backspace` icon. It removes the last digit, matches the number keys (always full strength, bold ink icon; owner 2026-12-07) and does nothing when nothing is typed, and VoiceOver names it in every language (Delete, Borrar, Löschen, Effacer, Apagar, 消す, 지우기, 刪除).

**How verified:** typecheck, lint and the full test suite pass; the strings test checks every language has the new label. On the simulator the keypad shows 1–9, then 0 and the faded delete key. Typing and deleting not tried there (no tap tool); the owner to try it.

## 2026-12-07: Confetti everywhere a picture is finished; the old star shower removed

**What changed:** owner report: saving a picture still showed the old star shower.
- I found two places still using it, and both now play the confetti that every other finish uses:
  - **Saving to Photos** (`SnapshotSheet`): it also plays the ta-da (`finishFeedback`). The sheet now closes when the 5 s confetti ends, or sooner with ✕. With Reduce Motion there is no confetti, and it closes after 2 s as before.
  - **Finishing Dot to Dot**: with Reduce Motion, no confetti.
- `showerStars` and its tests were removed, since nothing uses them now. The small star pops on each fill stay.
- The "Color it!" button in Trace and Dot to Dot was the last untranslated text. It is now `S.play.colorIt` in every language ("Colour it!" in U.K. English).

**How verified:** typecheck, lint and the full test suite pass. A search finds no `showerStars` left. On the simulator, finishing Dot to Dot needs drawing, so the owner should check it and a save to Photos on a device.

## 2026-12-07: Website in eight languages, sitemap and search engine basics

**What changed:**
- New `tools/site/build.py` generates the site from one template: English plus Spanish, German, French, Portuguese (Brazil), Japanese, Korean and Traditional Chinese, under `/es/` … `/zh-hant/`.
- Each page has:
  - hreflang links to the others and a canonical link
  - its own Open Graph locale
  - schema.org `MobileApplication` data
  - a footer language switcher
  - its own screenshots (`site/media/<code>/`, 1100 × 825 JPEGs from the localised App Store sets)
  - for non-English pages, a top image of their own screenshot instead of the English-captioned video
- Also new: `sitemap.xml` (with the language alternates) and `robots.txt`.
- The English text gained two FAQ entries (turning off music and sounds; languages) and now mentions the sum gate.
- The support email is read from `LCW_CONTACT_EMAIL`, not stored in the script (a privacy guard refused it in the file). The owner ran the build with their address on 2026-12-07, so `site/index.html` and the seven language pages are generated in the repo.
- `style.css`: the switcher, and the top screenshot sized like the other images.

**How verified:**
- A preview build (placeholder email) in a scratch folder was served locally and opened in Safari on the iPad simulator. The German page (top, help and footer with the switcher) and the Japanese page (top) render correctly, with their own screenshots.
- `sitemap.xml` parses as XML, and the JSON-LD parses.
- Each page carries 8 language links plus x-default.

**Next:**
1. The owner runs `LCW_CONTACT_EMAIL=<address> python3 tools/site/build.py`.
2. Native-speaker check of the page texts.
3. ~~Publish~~ **Published 2026-12-07** at the owner's request (public repo commit c30525a). All eight pages, `sitemap.xml`, `robots.txt` and the screenshots return 200 on littlecolorworld.app.
4. Google Search Console setup (docs/ASO.md).
5. Theme landing pages for themes cleared for marketing.

The old `site/media/01–10` JPEGs at the media root were removed with the owner's OK. A check of all 209 local links on the eight pages finds none missing.

## 2026-12-07: Christmas first in the Color list

**What changed:** owner request. `content/themes.json`: Christmas is order 1, then Halloween, Animals, Dinosaurs, Unicorns, Insects, Sea Animals and Space, each moved down one; the rest are unchanged. Newly downloaded themes still come first with a NEW badge.

**How verified:** the content index was rebuilt; typecheck and 1602 tests pass. On the simulator the Color list opens with Christmas, then Halloween and Animals.

## 2026-12-07: No white line around coloured-in picture covers

**What changed:** owner report: with a background colour, a picture's cover in its theme's grid showed a thin white line on the right and bottom, on every page. The card's size is often fractional and the canvas's pixels round down, so the white card showed through the last pixel row and column. `PageThumbnail` now puts the background colour behind the canvas for `cover` thumbnails too, as it already did for the theme covers (`content`), so a rounding gap shows the background colour.

**How verified:** on the simulator, Happy Pumpkin in the Halloween grid with a salmon background. Before the fix there was a 1 px white row between the picture and the orange border (pixel (500, 692) was pure white). After it, no white pixels along that edge. Typecheck, lint and 1602 tests pass.

## 2026-12-07: Color's lists show the next row on every iPad, like the other lists

**What changed:** owner request: make the Color mode's theme list and picture grid match the other lists, so the fourth row shows and children see there is more.
- **Cause:** on smaller iPads the cards could not get flat enough to fit 3⅓ rows, so the Color lists lost the peeking row and even cut the third. The Color lists are tallest: theme cards have a name pill, and a theme's pages used wider cards (29% instead of 27%).
- **Card sizing:** it moves into `src/ui/pickerLayout.ts`. When even the flattest card is too tall, the card gets narrower, so a quarter to a half of the next row always shows. It never gets so narrow that four fit across. Theme cards may go flatter (2.2:1) since their covers fit the drawing.
- **Picture grid:** a theme's pages now use the same 27% width as every other list.

**How verified:** new `pickerLayout.test.ts` checks the iPad 13", 11", 10.9" (10th gen), 10.2" (9th gen) and mini. For both plain lists and theme cards: three full rows, 25–60% of a fourth, three across and never four. On the iPad Pro 13" simulator, the Halloween grid now matches Color by Number. On the iPad (10th generation) simulator (the app installed from the existing build), the theme list and the Halloween grid both show three across with the fourth row peeking. There, theme cards are flatter, so their covers look a little smaller. Typecheck, lint and the full test suite pass.

## 2026-12-08: Seasonal backdrops

**What changed:** owner request: make the app more joyful for festivals without sending an update for review each time (decision D14).
- **Seasons:** a season dresses the Sunny Meadow on its days: sky and hill colours, which meadow parts stay, vector art pinned to the screen edges, a moving effect, and a drawing on the Home title. Afterwards the meadow returns by itself, offline too. Format and date rules: `src/content/schema/season.ts`.
- **Built in:** Christmas "Snowy Meadow", Chinese New Year "Lantern Sky" and Halloween "Pumpkin Patch", drawn by `tools/seasons/draw.ts` into `content/seasons/`. The owner chose these looks from two options each; Diwali was left out; every season shows in every country.
- **Downloads:** the signed manifest gained `seasons`. The launch check downloads, verifies and saves new or changed seasons, and deletes ones no longer listed. New command `npm run lcw -- pack season <id>`; `pack manifest` and `pack deploy` include seasons.
- **Effects:** snow, lanterns, sparkles and bats (`src/ui/SeasonEffect.tsx`), on the full backdrop only, paused off-screen, still with Reduce Motion.

**How verified:** new tests: `season.test.ts` (date windows including the Christmas year change, overlaps, built-in versus downloaded, schema refusals, every built-in drawing parsed by CanvasKit and kept inside its viewBox) and `seasons.test.ts` (download, skip when unchanged, upgrade, removal, checksum and schema refusals, too-old app, damaged saved file). On the iPad Pro 13" simulator (today, 8 December): Home and the Color list show Christmas with falling snow. With a temporary extra date window, Halloween and Chinese New Year also checked on Home; the Chinese New Year right-hand lanterns were removed after they ran into the Settings button. `pack season` was tried and its output removed. Typecheck, lint and all tests pass.

**Not yet:** the production signing key (`PUBLIC_KEY_HEX`) is still empty, so release builds never check the CDN: downloaded seasons (and picture packs) reach no one until the owner runs `npm run lcw -- pack keygen` and the key ships in a build. Built-in seasons work without it. Not tested on a real iPad yet (effect smoothness on older iPads).

**Next:** the owner runs `pack keygen` before the next build; a native check of the effects on an older iPad.

## 2026-12-09: Packs bring pictures to every activity

**What changed:** owner request: push new pictures often, not only to Color but to the other activities too.
- **Format:** pack.json gained `modes` (Color by Number, Dot to Dot, Magic Reveal, Puzzle, Trace entries). A pack can now carry only entries, for pages the app already has. pack.json may be up to 1 MB.
- **Checks:** before installing, each entry passes the same check `npm test` runs on bundled ones, against its page (`src/features/content-updates/modes.ts`). A pack installs whole or not at all.
- **Lists:** each activity's registry merges bundled and downloaded entries (`src/content/modeList.ts`); Shadow Match and Memory Pairs follow. Entries for CDN-only pictures stay out of the app bundle (`isBundledItem`, content/remote.json `items`).
- **NEW badges:** migration 4 adds `new_item`; downloaded entries are first with NEW in all five pickers until tapped.
- **Tool:** `pack build` carries every entry for its pages, and `--items mode:id,…` adds entries for pages the app has.

**How verified:** new tests: packs with pages and entries install and are badged, an entries-only pack installs, and five kinds of bad pack are refused (missing page, a part the page lacks, a missing Color by Number picture, dots from an older page version, a reused id, an empty pack); `modeList.test.ts` checks the merged lists and that bundled ids count as taken. A trial `pack build --items numbers:number-earth,dots:dots-earth` produced a 0-page pack with both entries (removed afterwards). Typecheck, lint and all tests pass.

**Not yet:** nothing reaches users until the owner creates the signing key (`pack keygen`) and it ships in a build.

## 2026-12-09: NEW badges on Home and until every new picture is opened

**What changed:** owner request.
- **Home tiles** (Color, Trace, Color by Number, Magic Reveal, Dot to Dot, Puzzle) show the NEW sticker while they hold a downloaded picture nobody has opened, and lose it once all have been. Only pictures the app still has count.
- **Themes** in the Color list keep NEW, and their place at the front, until every new picture in them has been opened, not just until the theme opens.
- The sticker is one shared component, `src/ui/NewBadge.tsx`.

**How verified:** `contentRepository.test.ts` now checks that opening a theme leaves its badge and that it goes when the last new picture opens. On the iPad Pro 13" simulator, with test rows in the app's database marking Earth new in Color, Color by Number and Dot to Dot: the three Home tiles showed NEW and Earth went first with NEW in Color by Number; after Earth was marked opened, Color and Color by Number lost the badge and Dot to Dot kept it. That simulator also had 28 leftover rows from a removed test pack, which led to the "only pictures the app still has" rule. Test rows removed afterwards. Typecheck, lint and all tests pass.

## 2026-12-09: First CDN trial: 14 new activity pictures, end to end on the simulator

**What changed:** owner request: test the CDN with new pictures in the activities besides Color.
- **New entries (download-only, listed in content/remote.json `items`):** Color by Number: Tulip (bloom-tulip), Wizard Frog (halloween-25), coloured with their Magic Reveal colours. Dot to Dot: Crab, Sailboat, Pterodactyl (`lcw dots add`). Magic Reveal: christmas-11, unicorn-01, orbit-rocket. Puzzle: halloween-29, animal-04, dino-18 (both with their Color by Number colours). Trace: maracas, Earth, animal-17 (`lcw trace add`).
- **Pack:** `more-activities` v1 (0 pages, 14 entries) in content/cdn/v1/packs, ready to publish once the production key exists.
- **Test key:** the old development signing key's private half was lost; a new throwaway pair was made (`.lcw-dev-signing-key`, git-ignored; `DEV_PUBLIC_KEY_HEX` updated). New `pack manifest --dev` signs with it.
- **Test:** `modeList.test.ts` now checks every download-only entry against its page, since the per-activity tests only see bundled ones.

**How verified:** `pack manifest --dev` + `pack serve`, then a fresh launch of the development build on the iPad Pro 13" simulator: "Content check: 1 installed", no failures. Home showed NEW on Trace, Color by Number, Magic Reveal, Dot to Dot and Puzzle; each list opened with its new pictures first, each with NEW. Wizard Frog (Color by Number) and Crab (Dot to Dot) opened and played. Typecheck, lint and all tests pass. The test-signed manifest was not committed.

**Next:** the owner runs `pack keygen`; then the same pack goes to the real CDN (to testers first once the tester list is built).

## 2026-12-09: Production signing key; first pack on the real CDN

**What changed:** the owner created the production signing key (`pack keygen`, in their login Keychain). Its public half is now `PUBLIC_KEY_HEX`, so builds from this one on check the CDN at launch. Build number 3 (`app.json` `ios.buildNumber`, Xcode `CURRENT_PROJECT_VERSION`) for the TestFlight build. `more-activities` v1 signed into the production manifest and deployed to Firebase Hosting.

**How verified:** `pack deploy --dry-run`: 3 files checked, signature matches the app's production key; then `pack deploy`. Still to check: the TestFlight build downloads it (owner).

**Note:** the build in App Store review has no key, so it never reads the CDN; only build 3 onwards does.

## 2026-12-14: 1.0 approved; next is 1.0.1

**What changed:** the owner reports the app is approved on the App Store. That build predates seasons, activity downloads and the signing key, so its users get no CDN content and no Christmas backdrop. The next version is set to **1.0.1, build 4** (`app.json`, Xcode `MARKETING_VERSION`/`CURRENT_PROJECT_VERSION`). Info.plist now reads both from the Xcode settings: it had 0.1.0 and build 1 written in by an earlier `expo prebuild`, so the build number 3 set on 2026-12-09 never reached a build.

**Next:** archive 1.0.1 (4), test the CDN pack on TestFlight, write What's New in every language, submit.

## 2026-12-14: Music in the activities

**What changed:** the owner's 5-year-old asked for music while doing the activities. The menu tune now carries on into every activity (Color, Trace, Color by Number, Magic Reveal, Dot to Dot, Shadow Match, Puzzle, Memory Pairs) at about half the volume (0.18 against 0.35), gliding down and up over 0.6 s without restarting, and dips under the finish ta-da. The music button and Settings switch turn it off everywhere. Three calmer activity tunes (marimba, music box, kalimba) were made and listened to first; the owner chose one tune throughout, only quieter, so nothing changes but the volume.

**How verified:** new `src/ui/music.test.ts` (fake player): menu level, activity level, back to menu with a single play() call (no restart), off means silent, and the dip under the ta-da and back. On the simulator every activity opens normally. Not yet heard on a device: the owner to listen on TestFlight.

## 2026-12-14: Website for the live app

**What changed:** owner request after approval.
- **Store button:** "Coming soon" becomes a "Download on the App Store" link (apps.apple.com/app/id6830079007) in all eight languages; the page's search-engine details carry the link too.
- **"Does it need the internet?":** still no, now adding that the app quietly checks for new pictures when online and sends nothing about the family (all eight languages; drafts for the native check).
- **Privacy policy** (effective 14 December 2026): describes 1.0.1's launch check for new pictures and seasonal backgrounds (plain downloads from Firebase Hosting, run by Google, which sees the IP address like any web server; nothing about the child is sent), the review button, and the addition/subtraction gate. It had promised downloads only on a tap and described a multiplication gate.

**How verified:** rebuilt with `tools/site/build.py`; the diff holds only these changes. The App Store link returned 404 and Apple's lookup found no listing on 2026-12-14, so publishing waits until the app shows in the store.

## 2026-12-14: 1.0.1 store page: languages and fresh screenshots

**What changed:** owner decisions: every language ships with 1.0.1 without waiting for native checks (D13 revised), and the store page should show the app is localised.
- The App Store's Languages line is read from the build (the `.lproj` folders); `CFBundleLocalizations` now also lists the eight (Info.plist and app.json, so it survives a prebuild).
- Every description gains "Speaks 8 languages" (in each language, its own first), and What's New opens with the languages.
- All nine screenshot sets re-shot: screenshot 3 says 18 themes with Christmas first, screenshot 10 gains an "8 languages" badge. `shots.sh` now clears NEW badges in its copy of the data; the Christmas backdrop was paused for the shoot and restored.

**How verified:** `listings.py` checks every limit; the run composed all nine sets; a contact sheet of screenshots 1, 3 and 10 (English, German, Japanese, French) shows the meadow, no badges, Christmas first and the new badge.

## 2026-12-25: iPhone polish, build 8, store assets for 1.1

**What changed:**
- iPhone (docs/IPHONE.md step 4): Colouring's buttons stacked at the top, bolder icons on phone buttons, the phone style button greyed out instead of hidden for the pencil and eraser. Trace is the last Home tile on both devices (owner).
- Store assets for 1.1 (docs/ASO.md): captions say **600+ pictures** with new ones added free (screenshots 1 and 4, every language), new promotional text, description and What's New (`tools/store/listings.py`). Order changed (owner): the unicorn "Made for ages 2 to 5" is second, Trace last. `compose.py --phone` and `PHONE=1 shots.sh` make the iPhone 6.9" sets (2868 × 1320, `store/ios/iphone-69[-code]/`).
- Screenshot tooling: `shots.sh` relaunches the app per shot with `-LCWScreenshots 1 -LCWRoute <path>` (development builds only, src/app/_layout.tsx) instead of opening links, because iPhone simulators ask "Open in…?" for every link. The same flag hides the LogBox banner and the seasonal backdrop (src/ui/SeasonArt.tsx), so the season files are no longer edited for a shoot.
- Logged a Word Search idea as D16 in docs/ROADMAP.md (after the iPhone release).
- Build 1.1.0 (8).

**How verified:** typecheck, lint, 1695 tests. iPad screens compared with the reference (docs/IPHONE.md step 4). Screenshot sets: see the next entry once shot.

## 2026-12-25: Christmas eyes solid, iPhone preview video, store assets for 1.1

**Christmas eyes (owner: "fix all hollow eyes, we don't want to color eyes"):** 12 of the 30 Christmas pages had eyes opened into colourable rings: the converter keeps only one pair of eyes black, and only eyes with a white shine, so faces with plain black eyes (Gingerbread Chef, Penguin) and second faces (Snow Friends, Gingerbread Pair, Elf Twins, Santa and Reindeer, the train's three faces, Candles, Cookies) lost theirs. `tools/christmas/generate.ts` now lists every eye with `eyeAt` on christmas-06, 10, 14, 15, 16, 17, 18, 20, 23, 26, 28, 29; re-imported as version 2 (nine with `--allow-removed`: the old eye rings are gone and some `small-` parts renumbered, so a coloring of these pages saved before this may show a few small parts blank or in another colour). Verified on a zoomed render of every face: all eyes solid black (with their shine where drawn), cheeks and mouths still colourable; the other 18 pages already had solid or closed eyes. 793/793 pages valid, 1695 tests.

**iPhone preview video:** `store/ios/app-preview/iphone-features-1920x886.mp4`, 29.4 s (docs/ASO.md "App preview video: iPhone"). New: `tools/store/take-phone.sh`, `story.py phone` (and `@<file>` cuts from a second take), `preview.swift` `PREVIEW_SIZE` and per-shot `take`, and `EXPO_PUBLIC_STORE_CAPTURE=1` for a local Release build without the season (src/ui/SeasonArt.tsx; never set for a shipped build).

**Screenshots:** all nine iPhone 6.9" sets and all nine iPad 13" sets shot with the 1.1 captions and order. `shots.sh` takes `LANGS` to re-shoot some sets. Two lessons from the shoot, kept in docs/ASO.md: a tap test can land on another simulator's window (it painted the iPad unicorn red mid-shoot, so eight iPad sets were re-shot), and editing files in the project while shooting makes the dev server reload the app on camera (four sets re-shot).

## 2026-12-25: Website prepared for 1.1 (publish after approval)

**What changed (owner: "keep it free, prepare the website changes now"):** `tools/site/build.py`, all eight languages: iPhone and iPad everywhere (titles, descriptions, lead, every FAQ answer, the turning-device question, requirements "iPhone with iOS 16.4 or later, and iPad with iPadOS 16.4 or later", schema.org `operatingSystem`); "600+ pictures" instead of "hundreds"; the price wording is now "Free, with everything included" ("Pay once" and "One small price" gone). Screenshots rebuilt from the 1.1 sets (`--media`, new file names; the gallery keeps its old order through `GALLERY`; obsolete copies removed), and the iPhone preview video added to "See it in action" (`site/media/4-iphone.mp4`, 1280 × 590, full width). The privacy policy says "iPhone or iPad" / "the device" instead of "the iPad" (no change to what it says about data, so the effective date stands).

**How verified:** the build ran for all eight pages; every media file a page links to exists; the English page has no "hundreds", "Pay once", "small price" or "on iPad" left. Not yet published: push the public site repo once 1.1 is live on the App Store.

## 2026-12-26: 1.1 (build 8) live on the App Store, iPhone and iPad

Approved and released: the first version for iPhone. The website for 1.1 was published by the owner the same day (support@littlecolorworld.app as the contact everywhere). Build 8 does **not** have the Christmas eye fix (12 pages, committed after it): that ships in the next build. Free until 2027-01-15, then $0.99.

## 2026-12-26: Board scroll arrows and "make my own colour"

**Why:** launch feedback asked for more pattern colours. Two tries at choosing a pattern's colour on the pattern board were built and dropped the same day (a colour column beside the patterns shrank the picture; a colour ball at the top of the patterns didn't feel right to the owner). The owner then asked for the original layout plus arrows that show there are more colours, and a rainbow button that opens a colour picker.

**What changed (iPad and iPhone):**
- `BoardScrollView.tsx`: every paint board (colours, glitter, patterns, rainbows) has an up and a down arrow tab that show only while there is more that way; a tap smoothly scrolls 70% of the board (`boardScroll.ts`), even with Reduce Motion on (owner; iOS itself still animates scrolling then).
- "Make my own colour": a rainbow-swirl ball (`src/render/SwirlDot.tsx`) first on the plain and glitter boards opens `ColorPickerSheet.tsx`, a big rainbow field (pale top, dark bottom); ✓ paints with the colour (a `custom` swatch; patterns use it too), ✕ cancels. The field is drawn from the same numbers as `fieldColor` (`customColor.ts`), so the paint matches the spot touched. The swirl ball is ringed and shows the made colour while it is in use.
- New VoiceOver labels in all eight languages (`makeColor`, `myColor`, `colorField`, `useColor`, `closeColors`, `moreAbove`, `moreBelow`). docs/UX.md updated.
- No change for the reset comment: reset already asks first and is undoable.

**How verified:** typecheck, lint, full test suite (new: `customColor.test.ts` for the field colours, edges, saved-data schema and VoiceOver steps; `boardScroll.test.ts` for when arrows show and where a tap scrolls). Screenshots on the iPad Pro 13" and iPhone 16 Pro Max simulators: the swirl ball above red and the down arrow at the bottom of the board on both; the sheet (opened at launch for the shot, reverted) shows the field, marker, colour ball, ✓ and ✕ without clipping. Tapping through (arrows, picking a colour, painting with it) is for the owner on the simulators and a device.

**Next:** owner tries it on the simulators; ships in the next build with the Christmas eye fix.

## 2026-12-26: Colour board polish (owner feedback on the simulators)

**What changed:** lifting the finger on the rainbow field picks the colour and closes the sheet (no ✓; VoiceOver double-taps the field). The board starts with the ten basic colours (red, orange, yellow, green, blue, purple, pink, brown, black, white), then each colour's shades; all 69 stay, so the listing's "69 colours" holds. The arrows have their own rows, always show and grey out when there is no more that way; the window between them is a whole number of balls tall and scrolls and snaps by whole balls, so no ball is cut off at rest. Arrow scrolls are always smooth (iOS animates scrolls under Reduce Motion too); the arrows are bolder.

**How verified:** typecheck, lint, 1707 tests (new: basics first; whole-ball window and arrow steps). Simulator screenshots on iPad Pro 13" and iPhone 16 Pro Max: whole balls between the arrows, the up arrow greyed at the top. The lift-to-pick gesture is for the owner to try by touch.

## 2026-12-28: Free Drawing: draw, tap ✓, then colour it (branch `feature/free-drawing`)

**Why:** the owner's child asked for "free drawing and then color". Owner choices: draw, tick, then fill; Home in three rows of three; autosave and Photos.

**What changed:**
- **Engine:**
  - `src/engine/photoPage` is copied from `feature/my-pages`: plain code, no native modules. Its converter is split into `photoToPage` and `linesToPage`, which takes a clean line mask. `linesToPage` has `gap`, `edgeAreas` and `hollow` options.
  - `src/engine/drawing/rasterize.ts` turns strokes into a mask: round pen tips stamped row by row, and eraser strokes clear.
  - `drawingPage.ts` has the canvas (`DRAW_CANVAS`, one paper part), pen widths, `DRAFT_ID`, `hasInk`, and `drawingToPage` (gaps up to 0.025, so about 25 units; the paper is a part; no hollowing, so solid scribbles stay solid and pen overlaps at corners don't turn into blobs).
- **Storage:** migration 5 adds the `drawing` table (`drawingRepository.ts`: page JSON plus the strokes, and `clearDraft`). The drawing in progress autosaves as artwork `draw:draft`.
- **Registry:** the `DRAWINGS_THEME` is hidden from the catalog; `setDrawings`, `getPage` and `listPages('drawings')` serve the drawings, and their ids are taken.
- **Screens:**
  - `/draw` (`DrawingsScreen`): New drawing, then the drawings with their progress.
  - `/draw/new` (`DrawScreen`): the colouring canvas on the blank page; pens 12/22/36 units; eraser 64; undo, redo and start over; the green ✓ opens `/color/<id>`.
  - The colouring screen's back button goes to `/draw` for drawings.
- **Home:** `HomeTiles` lays out a tile list three per row: Color, Draw, Color by Number / Magic Reveal, Dot to Dot, Trace / Shadow Match, Puzzle, Memory Pairs. There's a new `sand` pastel and `DrawPeek`; `compactTileWidth` fits three rows.
- **Small additions:** the `plus` icon; strings in 8 languages plus en-GB (`home.draw`, `pick.draw`, `S.draw`, `themes.drawings`); a dev-only `?demo=1` / `?demo=finish` on `/draw/new` draws a house and sun.
- **Docs:** UX "Free Drawing" and Home, PRODUCT item 3, ROADMAP D19.

**How verified:**
- **Checks:** typecheck, lint and the full suite. New tests:
  - `rasterize.test.ts`: pen width, eraser, dot, square to 2 parts, a toddler's gap closed, a circle to a valid page, a 20-unit gap closed, `hasInk`;
  - `drawingRepository.test.ts`: newest first, strokes kept, only the draft cleared;
  - registry: drawings served but kept out of the catalog;
  - the migration table list.
- **iPad Pro 13" simulator (dev build, no native change, so no rebuild needed):**
  - **Home:** the 3×3 grid fits.
  - **Draw screen:** the demo drawing, pens, eraser and ✓.
  - **After the ✓:** 5 parts (roof, wall, door, sun, sky) in 1.7 s on the debug build, opening in the colouring screen.
  - **/draw:** lists the drawings.
  - **Real touch:** the owner drew a shape by hand on the simulator, tapped ✓ and filled it blue. The database shows 2 real strokes and the saved fill.

**Not checked yet:**
- the iPhone layout (three rows of tiles on a phone, the Draw screen's compact rails);
- speed in a release build on an iPad;
- Save to Photos from a drawing.

**Note:** the iPad simulator's database is now at version 5 (`drawing`), so main's build stops on it until the app is reinstalled there.

**Next:** the owner and child try it. Merge `feature/free-drawing` into main when it's ready to ship.

## 2026-12-28: Free Drawing: a zigzag keeps its corners; Draw tools match colour mode; New drawing card

**Changed (owner reports, branch `feature/free-drawing`):**
- **Gaps:** the owner drew a wave and its zigzag corners came out filled in.
  - **Cause:** closing gaps by growing the lines about 12 units and shrinking them back (the photo method) also fills any narrow corner.
  - **Fix:** `src/engine/drawing/bridge.ts` `gapBridges`. Only a stroke's two ends are looked at. An end within 26 units, edge to edge, of another line, or of its own stroke further along, gets a short bridge stroke. Ends already touching get none. `drawingToPage` draws the strokes and bridges with only a 1-pixel closing, so everything else stays as drawn.
- **Draw tools:** the tool panel is now the colouring rail, exactly:
  - `RingButton`, the tool pictures and the rail constants are exported from `Palette.tsx`; the palette itself is unchanged;
  - brush and eraser stickers in white circles on the light-blue rail;
  - the pen's three size dots under a divider, shown while the pen is picked.
- **New drawing card:** a round sand toy button with a white plus. The crayon-and-plus versions were rejected by the owner.

**How verified:**
- Typecheck, lint and 1724 tests. New tests: a zigzag's V stays paper 60 units down its middle (the old method filled it there; checked both), a bridge for a 6-unit gap, none for lines that already cross.
- The owner's 7 saved simulator drawings, converted again: the zigzag teeth that were filled are now sharp, and the other drawings are unchanged (the same part counts, except the demo house losing its extra slivers).
- Simulator screenshots of the Draw rail next to the colouring palette.

## 2026-12-28: Free Drawing: Shapes (branch `feature/free-drawing`)

**Why:** the owner asked for ready-made shapes, so toddlers who can't yet close a shape still get clean parts to fill.

**What changed:**
- **Engine:** `src/engine/drawing/shapes.ts`:
  - five outlines (circle, square, triangle, star, heart), centred, radius 1;
  - `shapeStroke` fills each outline with points about 4 units apart, so the canvas's smooth line keeps the corners, and runs the end just past the start so it always closes;
  - `fingerToShape` centres the shape where the finger pressed and sizes it by the farthest drag (a tap gives 110; drags are kept between 40 and 360).
- **Canvas:** `ColoringCanvas` has an optional `shapeStroke` prop that turns the finger's path into what is drawn, live and when saved. Colour mode doesn't pass it.
- **Draw rail:** a third tool, Shapes (a pink star), with the five shapes under the divider, as `ShapeGlyph` (Skia). The rail scales to the panel's measured height (`PANEL_NEED`) as well as the phone scale.
- **Text:** `S.draw.shapes` and `shapeNames` in 8 languages.
- **Demo:** dev-only `?demo=shapes` places one of each shape.

**How verified:**
- Typecheck, lint and the suite. New tests in `shapes.test.ts`: each of the five closes into exactly one part plus the paper; the square keeps its corner and its points are at most 4 units apart; a tap gives the default size, a drag sets the size, and a huge drag is capped; a circle and a triangle overlapping give 4 parts.
- **Simulator (iPad Pro 13"):** all five shapes drawn crisply, and the rail shows the three tools and the five shapes, fitting the panel.
- **Not checked yet:** placing and sizing a shape by touch, and the rail on a small iPad or a phone.

**Later the same day (owner):**
- **Shape size follows the finger:** dragging back now shrinks a shape. The size follows the finger's current distance, not the farthest it went; this is tested.
- **The rail is one column of equal buttons:** free form (the `draw` wave icon), the five shapes, a divider, the three widths (always shown), a divider, then the eraser. The widths apply to pen lines, shape outlines and the eraser (`ERASER_WIDTH` 32, 64 and 100). The rail scales to the panel (`PANEL_NEED`); it was checked on the 13" iPad simulator.

## 2026-12-28: Free Drawing merged to main

**What:** `feature/free-drawing` was merged into main (merge commit, owner: "pretty confident on this feature"). Main now has the Draw tile (Home in three rows of three), `/draw` and `/draw/new`, shapes, the `drawing` table (migration 5), and `src/engine/photoPage` (pure TS, shared with My Pages).

**Still on its own branch:** `feature/my-pages`. Before it merges: renumber its `own_page` migration from 5 to 6 (and the table list in the migration test), and merge `src/engine/photoPage` with main's version, which now has `linesToPage`.

**Verified:** typecheck, lint and the full suite on main after the merge.

**Next:**
- Ships in the next build (What's New: drawing and shapes).
- Check on a phone and the iPad mini by touch.
- Watch the speed of the ✓ in a release build on an iPad.

## 2026-12-28: Word Search (branch `feature/word-search`)

**Why:** the owner's idea (ROADMAP D16), designed today: a picture word search, a matching game rather than reading. Owner choices: Home in two rows of five; English, Spanish, German, French, Portuguese and Japanese; the child picks the paint, as in colour mode.

**What changed:**
- **Engine** (`src/engine/wordSearch/puzzle.ts`, pure):
  - seeded placement across or down; `lettersOf`, so one kana is one cell;
  - filler letters;
  - `isSafe`: blocked words across, down and backwards are refused unless wholly inside a hidden word, and each hidden word must read exactly once;
  - `lineOfCells`, which snaps a drag to a row or column, and `wordAt`, which finds a word either way round.
- **Content:**
  - `content/wordsearch.json`: 26 pictures with drafted words.
  - `src/content/wordSearch.ts`: filler and blocked lists per language, `wordRounds` (three words, never one inside another), and `roundPuzzle` (cached, one size bigger if needed).
  - Rounds: en 8, es 4, de 6, fr 4, pt-BR 4, ja 7.
- **Screens:**
  - `/words` (rounds with checks, from `activity_progress` 'words': `saveWordsDone`, `loadWordRounds`);
  - `/words/[roundId]` (`WordSearchScreen`, `WordGrid`);
  - a `paintOnly` option on `Palette` and `PaletteCompact`.
- **Home:** five per row with the Word tile and `WordPeek`, and the `rose` pastel.
- **Text:** in 8 languages.
- **Demo:** dev-only `?demo=2` / `?demo=all` on a round.

**How verified:**
- typecheck, lint and 1760 tests;
- `puzzle.test.ts`: placement, the same grid from the same seed, 200 seeds all safe, kana, words that can't fit, backwards blocked words, a blocked word inside a word versus spilling into filler, drag lines, either direction;
- `wordSearch.test.ts`: each language's words have pictures and fit, every round is safe with each word once, no word contains another, and no Word Search in Korean or Chinese;
- the progress store test;
- **iPad Pro 13" simulator:** Home in two rows of five with the peek; the round screen; found words in pink and blue glitter with their pictures coloured; all found with Color it! and More words under the grid.
- **Fixed during the check:** a hint left glowing on a word found since.

**Not checked yet:**
- dragging by touch;
- the confetti on a real finish;
- the iPhone and iPad mini layouts;
- Japanese on screen.

**Owner to do:** native-speaker checks of the word lists and the blocked lists (es, de, fr, pt-BR, ja).

**Later the same day (owner changes):**
- **No palette:** found words take ready-made paints (`src/features/words/paints.ts`: `roundPaints`, shuffled per round). The palette's `paintOnly` was removed again, so `Palette` and `PaletteCompact` are as on main.
- **Grid sizes:** 4×4 (default, 3 words of up to 4 letters), 5×5 (3, up to 5), 6×6 (4, up to 6), as round buttons on the right.
- **Colour it:** the child picks which picture to colour.
- **Endless rounds:**
  - `randomRound(lang, size, seed)` replaces the fixed rounds; the round list, the round route and the 'words' progress rows are gone, and `/words` opens a round.
  - The word list grew from picture names to 124 pictures (6 letters at most per language).
  - Found pictures without Color by Number colours get cheerful colours part by part (`foundFills`).
- **Verified:**
  - typecheck, lint and 1759 tests; `wordSearch.test.ts` checks 25 random rounds at each size in every language: safe, the right word count, no repeated picture, no word inside another;
  - iPad simulator: a 4×4 round with BIB (orange stars) and MOON (sky) found and coloured; a finished round (BEE, BOAT, OVAL) with the three pictures to pick and More words.
- **Docs fix:** the Free Drawing commit (`b0afa5a`, on main) dropped the `## Parental gate` heading from docs/UX.md. It is put back here, so main gets it when this branch merges. The My Pages branch's UX edit dropped it the same way; check it when that branch merges.
- **Finish layout (owner: the grid shrank when a round was done):** the finish row under the grid is gone, so the grid keeps its size. The clue cards turn into the "Color it!" buttons (pink border, palette badge, a gentle wiggle, "Color it!" above), and More words is a big blue button at the top of the right column. Checked on the iPad simulator: a finished 4×4 round (MARS, ANT, SUN) at full grid size.
- **Owner, the same day:**
  - **Words carry over:** a size change keeps the words that still fit (`randomRound`'s `keep`; tested both bigger and smaller). Only More words brings new ones.
  - **More words** is a green ✓.
  - **Paints:** solid colours only.
  - Checked on the iPad simulator: a finished round (ROSE, PEN, MOTH) in solid sky, pink and lilac, with the green ✓.  - **Layout matches the other games:** the size choice is `SizePicker` (4 / 5 / 6) in the top bar, with the title, and the green ✓ is top right. On a phone they go in a `SideRail`. The right column is gone, giving the grid more room. Checked on the iPad simulator: a round in progress (MARS found) and a finished one (CAKE, CRAB, SUN) with the ✓ top right.
- **Owner: tone down the colours, check the iPhone.**
  - **Colours:** the paints are now soft pastels.
  - **iPhone 16 Pro Max simulator:** Home in two rows of five, all labels showing, with a readable Word Search peek. The round screen has the side rail (back, 4/5/6, and the ✓ when done), the clues and the grid. A finished 6×6 fits.
  - **Found and fixed:** six-letter words (WREATH, CRAYON) ran off a phone's clue card. The tiles are now sized to fit the card, 15 pt for six letters.
  - **Demo:** dev-only `?grid=5|6`.
  - **Simulator settings:** `LCWRoute` and `LCWScreenshots` were set on the iPhone simulator for these checks and removed afterwards.
- **Phone Home tile:** Word Search's peek is a 3×3 with one three-letter word (COW in English), because the 4×4's letters were too small. The iPad keeps the 4×4. Checked on the iPhone simulator; the simulator settings were removed again.
- **"Color it!" no longer shifts the cards:** the label above the clues is always there with a fixed height: "Find the words" with a magnifier while playing, then a pink-ringed "Color it!" pill. Checked side by side on the iPad simulator: the cards are in the same place.


## 2026-12-28: Word Search merged to main; Trace colours itself (branch `feature/trace-polish`)
- **Word Search** committed on its branch (`0598475`), merged into main (`4b4dd38`) and pushed. Full suite before the merge: 1,760 tests passed (the run took 10.6 minutes; one suite is slow, not yet looked into).
- **Trace finish colours the picture** (owner: Trace "doesnt look great"; can it colour itself?): after the last stroke the parts fill one by one over about 1.3 s with confetti; reopened finished pictures and their `/trace` cards show the colours. Colours for all 37 Trace pictures hand-picked from labelled previews into the new content/colors.json; `src/content/pictureColors.ts` reads them; `src/features/coloring/pictureFills.ts` (hand-picked, else Color by Number, else cheerful in turn) now also serves Word Search.
- **Bolder guide:** the faint picture at 20% (was 30%), and the dots are beads: a ring in the crayon's colour with a white middle, bigger and further apart.
- **Verified:** typecheck, lint, tests (new `pictureColors.test.ts`: 37 pages' parts exist, plain hex, every Trace picture covered). Contact sheets of all 37 pictures in their colours checked by eye. iPad simulator: the firefly partway (beads read clearly), the koi and vampire finished; a screen recording of the reindeer with Reduce Motion off showed the parts filling one after another under confetti, and with Reduce Motion on, all at once without confetti. The simulator's Reduce Motion was put back on afterwards.
- **Not checked:** a real finger trace to the finish (the demo switch uses the same finish code); the iPhone layout (unchanged apart from the canvas).
- **Next:** owner review on device; maybe fill each stroke's parts as it closes.

## 2026-12-28: TestFlight 1.1.1 (11)
- **What:** main at `bb897f2` (Free Drawing, Word Search, Trace colours itself) archived as 1.1.1 build 11 (`app.json` `ios.buildNumber`, Xcode `CURRENT_PROJECT_VERSION`) and uploaded with `xcodebuild -exportArchive` (destination upload). App Store Connect accepted it and is processing it.
- **Note:** Apple warns that from April 2027 uploads need the iOS 27 SDK (Xcode 27); this build used iOS 26.2.
- **Note:** the Release archive swaps the prebuilt React Native core and Hermes to Release; a later simulator Debug build may need the swap back (docs/ARCHITECTURE.md §13).
- **Next (owner):** try it on TestFlight; the What's New for 1.1.1 in docs/ASO.md still covers only the eye fix.

## 2026-12-28: Website visitor numbers (Cloudflare Web Analytics)
- **What:** `littlecolorworld.app` added to Web Analytics in the owner's Cloudflare account (manual JS snippet). The snippet is on the 8 language pages (tools/site/build.py) and the privacy page. The app is unchanged and still has no analytics.
- **Wording:** the privacy policy has a new "This website" section and date; the "no analytics" line on every language page now says it is about the app (translations are drafts by Claude).
- **Published the same day** (public repo `44816ca`): all 9 live pages carry the counter.

## 2026-12-28: Word Search: found letters sometimes stayed white (branch `fix/word-search-paint`)
- **Report (owner, child on TestFlight/device):** a word is found and its picture colours, but sometimes the letters get no colour until the next touch.
- **Likely cause (not reproduced on the simulator):** each painted letter drew its dot in its own small Skia canvas (up to 36 in a 6 × 6, plus the clue tiles); a found word mounts several at once, and a newly mounted canvas can stay blank until something redraws it.
- **Fix:** the dots are plain round views now (`src/features/words/PaintDot.tsx`), in the grid and the clue tiles; the paints are solid colours, so they look the same.
- **Verified:** typecheck, lint, tests. The simulator screenshot taken then turned out to be running the old bundle (the simulator app had lost Metro at 19:13 during the first Release archive), so it proved nothing; the owner confirmed the fix on TestFlight build 13.
- **Next:** owner's child to try it on a device build.

## 2026-12-28: TestFlight 1.1.1 (12)
- **What:** main with the Word Search paint fix, archived as 1.1.1 build 12 and uploaded the same way as build 11.

## 2026-12-28: Free Drawing: shapes no longer jump in size (branch `fix/draw-shape-size`)
- **Report (owner, TestFlight):** dragging a shape out, its size went big and small; it should grow smoothly.
- **Cause:** a press showed the medium tap size (110); once the finger moved 16 units the size switched to the finger's distance, still tiny, so it snapped to the smallest (40) and then grew. On a real fingertip, small wobbles also made the size pulse. The simulator's steady mouse hid both.
- **Fix (`fingerToShape` in src/engine/drawing/shapes.ts):** while the finger is down the size is the distance from the press, from the smallest size up, taken from the average of the last three points (3 units apart, so it barely lags); the medium size is only for a tap that lifts without moving. ColoringCanvas tells it whether the finger has lifted.
- **Verified:** typecheck, lint, tests; new test: a finger moving out 4 units at a time with a 3-unit sideways wobble never shrinks the live shape and never grows it more than 5 units a step, and an unmoved press shows the smallest size. Not tried by hand: the simulator cannot drag with a finger's wobble; the owner to check on TestFlight.

## 2026-12-28: Trace no longer breaks when a finger drifts (same branch, `fix/shape-and-trace`)
- **Report (owner, TestFlight):** tracing is not smooth; it often breaks and they had to start again.
- **Cause:** the ink only followed a finger within 56 units of the line and at most 72 ahead of the ink. A toddler drifts off, carries on beside the line, and comes back further on: by then the finger was past the 72, so nothing counted until they went back to the lead dot.
- **Fix (`traceStep`, src/engine/tracing/trace.ts):** a catch-up: once a stroke is started, a step with both ends on the line, up to 200 units ahead of the ink and moving forward, moves the ink there. A tap far ahead, tracing backwards, or starting a stroke away from its dot still count for nothing.
- **Verified:** typecheck, lint, tests. New tests: a drift-and-return on a straight line; catch-up limits (too far, backwards, new stroke). New src/content/traceDrift.test.ts runs a wobbly finger (30-unit zigzag, and a 75-unit drift for 110 units every 300) round all 34 Trace pictures: all finish now, and with the catch-up off all 34 broke. Not tried by finger: the simulator cannot drag; owner to check on TestFlight.

## 2026-12-28: TestFlight 1.1.1 (13)
- **What:** main with the shape size and trace catch-up fixes, archived as 1.1.1 build 13 and uploaded as before.

## 2026-12-28: Shapes and Trace still misbehave on the iPad (build 13), not yet explained
- **Report (owner):** Word Search is fixed on build 13; Free Drawing shapes still jump in size and Trace still breaks.
- **Checked and ruled out on the simulator:** the shape size under a real injected mouse drag (a small CGEvent tool posting to the Simulator window) grows smoothly, 40 → 249 in even steps, so `fingerToShape` is right. A model of a slow device (the screen re-rendering only every 1–10 touch samples) still finishes all 34 Trace pictures, so stale render state is not the cause.
- **Gotcha:** after a Release `xcodebuild archive`, the simulator app can lose Metro; relaunch it (`simctl terminate` + `launch`) before trusting a simulator check. The Metro log file also stopped updating twice.
- **Next:** see it on the owner's iPad Pro 11" (3rd gen, 120 Hz): connect it by cable and run a build that logs touches, or a screen recording from the owner.

## 2026-12-28: Free Drawing and Trace smooth on the iPad (branch `fix/smooth-touch`)
- **Report (owner, TestFlight build 13):** shapes still jumped while sized, and tracing still broke.
- **Found on the owner's iPad** (a temporary touch-logging Release build, Developer Mode on, the iPad registered to the team; then Time Profiler and System Trace through xctrace): touches reached the app late and in bursts, up to 1.7 s, and the main thread spent about 90% of its time in Skia's CPU path renderer. Cause: the Home screen's Christmas snow (SeasonEffect) redrew a full-screen path every frame, even under another screen and with its clock stopped. On the simulator, the idle main thread went from about 2,400 samples in 6 s to 37 without it.
- **Fixes:**
  - SeasonEffect is mounted only while its screen is focused, and not at all with Reduce Motion (the still art stays).
  - Free Drawing (pages without an outline): finished strokes in one canvas that redraws only when a stroke is added; the stroke under the finger in its own always-mounted canvas, which holds the finished stroke until the page has drawn it (no flicker on lift).
  - Trace:
    - the picture's fade is a view opacity;
    - finished ink and upcoming beads are in a canvas that redraws only when a stroke completes, and the current stroke is in another;
    - beads are circles;
    - the screen redraws at most once a frame, while each touch is measured from the latest state (`latest` ref; touches queued during a stall had all been measured from the last render);
    - the lead dot pulses only while it waits;
    - the stroke-finish stars are views (`StrokeStars`).
  - Trace engine: where another stretch of the stroke, at least 30 back along it, is about as near the finger (a stalk down and back up), the earlier is taken (`earlier: 10`). Before, on the firefly's tail light the ink jumped to the way back up and stuck. The first version also preferred the previous segment's end and pinned the ink to corners; the full-picture test (traces.test.ts) caught it, and only other stretches count now.
- **Verified:**
  - typecheck, lint, all tests; new test: a short stalk, which fails without the fix (96 instead of 30).
  - On the owner's iPad, touch logs: build 1, 14 stalls in 8 traces; build 7, 4 stalls, all just after a stroke's stars; build 8, none in 5 traces (15 strokes, 2,731 touches). The owner: "shapes smooth now", "trace is smooth now".
  - Build 8 had the first, broader version of the stalk rule; the final one only narrows it, checked by tests.
- **Owner's iPad:** a development build is installed over the TestFlight app (reinstall from TestFlight); Developer Mode is on; the iPad is registered to the developer account.
- **Next:** the Home snow, while showing, still costs the main thread (about half its time on the simulator); draw it cheaper later.

## 2026-12-28: TestFlight 1.1.1 (14)
- **What:** main with the smooth-touch fixes, archived as 1.1.1 build 14 and uploaded as before (no touch logging: EXPO_PUBLIC_TOUCH_LOG unset, src/debug removed).

## 2026-12-29: Brush and pencil drew nothing on a finished drawing (uncommitted, on main's working tree)
- **Report (owner, TestFlight build 14):** in Free Drawing, after the tick, the brush and pencil do not work (phone; checked on iPad too).
- **Cause (older than the 28 Dec changes):** a stroke is clipped to its part minus every part above it (`visibleArea`, src/render/useSkiaPage.ts). A finished drawing (and a photo page) has its lines as a locked "artwork" part on top, a big traced even-odd shape; on device and simulator Skia returned no path for "part minus artwork", so there was no clip and the stroke was not drawn (undo still lit up). Normal pictures were fine.
- **Fix:** on pages without an outline, locked parts are not cut out of the clip; PageArtwork draws them again above the paint, as an outline is. The live-stroke canvas is now only for Free Drawing's paper (no outline and no locked parts), so paint never shows over a drawing's lines while dragging.
- **Verified:** typecheck, lint, 1,837 tests. iPad simulator: an old drawing and a new one made of a circle, square, star and heart: brush and pencil strokes show, stay inside their part, the lines on top; brush on a normal picture unchanged. iPhone simulator: the same drawing's strokes show (that simulator's database skipped the drawing table, because the My Pages branch had used migration 5; created by hand for the check, then restored).
- **Next:** needs a new TestFlight build (15) before 1.1.1 is submitted.

## 2026-12-29: TestFlight 1.1.1 (15)
- **What:** main with the drawing brush fix, archived as 1.1.1 build 15 and uploaded as before. This is the build to submit (see docs/ASO.md "Release plan for 1.1.1").
- **Owner tested build 15** (2026-12-29): "it looks good" (drawing brush and pencil, tracing).

## 2026-12-29: Softer Draw, Dot to Dot and Word Search tiles on Home (branch `polish/home-peeks`)
- **Owner:** those three tiles looked off, with quite bright black lines.
- **Change:** Draw peek: lines 6 (was 9) in charcoal `#4A4458` on a pale sky `#EAF6FF`; Dot to Dot peek: `soft` look (thin warm `#F08A5D` line, grey-violet `#7A7088` dots and numbers; the game and its list keep full ink); Word Search peek: letters `#5E5670`, weight 800.
- **Verified:** typecheck, lint, tests; iPad simulator before/after screenshots of Home.
- **Puzzle tile** (owner: its pieces were not the new ones): the peek is now a 2 × 2 jigsaw of the same pig (the game's `JigsawPiece`, fixed knobs), the last piece popped out with a white edge and shadow. Checked on the iPad simulator.

## 2026-12-29: TestFlight 1.1.1 (16)
- **What:** main with the Home tile polish, archived as 1.1.1 build 16 and uploaded as before. This is now the build to submit.

## 2026-12-29: Picture Puzzle finishes full size (branch `polish/puzzle-finish`)
- **Owner:** once the last piece fits, fade out and show the completed picture at full canvas; finished at one side doesn't look good.
- **What:** `FinishedPicture` in src/features/puzzle/PuzzleScreen.tsx: the picture starts exactly over the board (the seams fade) and grows to the card's full 4:3 box, centred; above the pieces (zIndex 50, a dragged piece lifts to 10) and below the ✓; the board and pieces are removed once it covers them. Reduce Motion: a fade at full size.
- **Verified:** typecheck, lint, tests. iPad simulator with Reduce Motion off: the Puzzle demo with three pieces placed, the last dragged in; frames every 0.25 s show the snap, the confetti, the seams fading, the picture growing to full size and nothing left over. Reduce Motion put back on. Not checked: iPhone.
- **✓ beside the picture** (owner: the check overlapped the picture): the finished picture fits the card less a column on the right for the ✓ (its size plus 32 each side), centred in the rest. Checked on the iPad simulator.

## 2026-12-29: TestFlight 1.1.1 (17)
- **What:** main with the Picture Puzzle finish, archived as 1.1.1 build 17 and uploaded as before. This is now the build to submit.

## 2026-12-29: A cuter Free Drawing picture for the store and social images
- **Owner:** the draw picture in the release images was "not very cute"; chose option A (sunny house) in the thin pen out of three scenes at two pen sizes.
- **What:** a dev-only demo drawing in src/features/drawing/demoDrawing.ts: a smiling sun, cloud, star, house with a heart window and round door, two flowers and grass, drawn with the app's own pen and shape strokes (straight lines get points every 8 units, since the canvas smooths a stroke through its points). `/draw/new?demo=cute` draws it; `?demo=cutecolor` also taps the tick and opens the colouring screen with `?demo=cute`, which fills each part from a point inside it with real palette swatches (`CUTE_PAINT`). All three are `__DEV__` only, like the existing demos.
- **Re-shot:** `store/social/whatsnew/src/draw.png` (iPad 13" simulator), then tools/store/whatsnew.py (carousel, Story frames, X image) and compose.py for `04-draw.png` in ipad-13-1.1.1, iphone-69-1.1.1 (iPhone simulator, borrowing the iPad's database because the iPhone one has the My Pages migration clash) and iphone-63-1.1.1 (resized). Both simulators' databases restored afterwards.
- **Verified:** typecheck, lint, 1,837 tests; the drawing turned into a page offline first (14 parts, the sun's face lines kept clear of the 26-unit gap bridging), then checked in both simulators' screenshots.
- **Not changed:** the clip-draw video still shows the earlier drawing being made.

## 2026-12-29: Reviews on the website
- **What:** a "What parents say" section under the hero on all 8 language pages, with the first two App Store reviews word for word (`REVIEWS` in tools/site/build.py, docs/ASO.md). Headings in the other languages are drafts by Claude.
- **Verified:** English on desktop and Japanese at phone width in the browser; nothing runs off the side.

## 2026-12-29: Free Drawing's tick is now a "Color it!" button
- **Owner (a child's test on iPad):** he didn't understand that the green ✓ meant "now colour it".
- **Change:** src/features/drawing/DrawScreen.tsx: the ✓ under the tool rail is gone; the same green "Color it!" button as Trace and Dot to Dot (palette icon + `S.play.colorIt`) sits in the top bar, and on a phone a palette button on the side rail. Like theirs, it appears once there is something to colour.
- **Also asked:** the eraser in the colouring screen does not rub out the drawn lines. Owner decided that is right: in colour mode the eraser only erases colour (a line-rubbing version was built and then reverted, not shipped).
- **Verified:** typecheck, lint, 1,837 tests. iPad simulator: a blank page has no button; after one line it appears in the top bar; tapping it opens the drawing in the colouring screen. The eraser there clears a bucket fill and brush paint (tested before the change, untouched by it).
- **iPhone simulator:** the palette button appears on the side rail under Back once something is drawn; finishing opens the colouring screen.
- **Next:** TestFlight 1.1.1 (18), which replaces build 17 as the one to submit.
- **TestFlight 1.1.1 (18):** archived and uploaded 2026-12-29 ("Upload succeeded"). This is now the build to submit.

## 2026-12-29: One app preview per device for 1.1.1
- **Owner:** the update had no preview; one for iPad and one for iPhone, quickly showing every feature (storyboard chosen from three).
- **What:** `store/ios/app-preview/update-1600x1200.mp4` (29.5 s) and `update-iphone-1920x886.mp4` (29.3 s); details and cuts in docs/ASO.md "App preview videos for 1.1.1". tools/store/story.py: the `UPDATE` storyboard (`update`, `phone-update`), end cards now say 10 activities.
- **Code:** src/features/games/storeCapture.ts: store-capture builds (`EXPO_PUBLIC_STORE_CAPTURE=1`, local only) deal Word Search, Puzzle, Memory Pairs and Shadow Match the same way every time; App Store builds are unchanged (Math.random). Build 18 does not need it.
- **Verified:** typecheck, lint, tests; both videos checked frame by frame (contact sheets every 0.5–1 s): each activity completes on screen, no notch, no caption from the old videos, under 30 s. Both simulators restored afterwards (dev apps, their databases, Reduce Motion on).
- **TestFlight 1.1.1 (19):** archived and uploaded 2026-12-29 ("Upload succeeded"), main at 9d0dccd. Same app as 18 for users (the store-capture deal only acts in local capture builds). This is now the build to submit.
- **Submitted 1.1.1 (19) for App Review** (owner, 2026-12-29): new description, What's New, promotional text, keywords ("kids" swapped for "drawing"), the 1.1.1 screenshot sets and only the two new previews (poster frame: Word Search finished), "Manually release this version". Release planned for Sat 2 Jan 2027.

## 2026-12-30: "For grown-ups" card and Apple's rating prompt (for the update after 1.1.1)
- **Why:** 0 U.S. ratings, and the only review button sat in Settings where few parents go. Owner approved the design and "Build it". Rules and wording: docs/UX.md "For grown-ups card".
- **What:** `src/engine/grownUpsCard.ts` (when it shows), `src/features/settings/grownUps.ts` (the count, saved on the device), `src/features/home/GrownUpsCard.tsx` (iPad card, phone tag), `askForRating.ts` (Apple's prompt), `useCountColored.ts` (Color and Draw). Every activity's ending counts one. Settings' review card is now "A note from the maker". Words in all languages; the translations are Claude's drafts and need a native reader.
- **New dependency:** `expo-store-review`, because Apple allows no other rating prompt. No tracking. It needs a new build.
- **Verified:** typecheck, lint, 1,849 tests. iPad Pro 13" simulator: colouring a picture counted once; with 5 finished on 3 days the card appeared by itself; card, sum, Settings, then Apple's prompt; ✕ hid it for 14 days. iPhone 16 Pro Max: the tag opens the sum and closing it hides the tag. Layout also seen on iPad mini and iPhone SE, and Settings in German on the SE.
- **Not tried by hand:** each activity's ending (the count is one line beside the ta-da), a drawing, and a real iPad.
- **Next:** owner tries it on a device; then a TestFlight build after 1.1.1 is out.

## 2026-12-30: Home's Memory Pairs and Word Search pictures fit every tile
- **Seen while checking the card:** Memory Pairs showed two cards instead of four on iPad mini, and Word Search's letters were cut on iPhone SE. Both used fixed sizes.
- **Change:** src/features/home/GamePeeks.tsx: the four cards are two rows sharing the space; the letters are sized from their box, at most as before.
- **Verified:** Home on the iPad Pro 13", iPad mini, iPhone 16 Pro Max and iPhone SE simulators; typecheck, lint and tests.
- **Watch for:** Home's gear icon was blank once on the iPhone 16 Pro Max simulator (the teal button was there), on a launch with four simulators starting together; it did not recur in 11 more launches. Cause unknown, not seen on a device.

## 2027-01-01: Pinch to zoom while colouring (branch `feature/zoom`, for 1.2)
- **Why:** two parent requests reached the owner (zoom, and a reward system); owner decided zoom in 1.2 and stickers in 1.3 (ROADMAP D20, docs/GROWTH_PLAN.md log has both briefs).
- **Change:** src/engine/geometry/viewTransform.ts gains `pinchView`, `clampZoom`, `isZoomed` and `MAX_ZOOM` (3×), pure with tests. src/features/coloring/ColoringCanvas.tsx takes `zoomable`: a pinch and a two-finger pan run alongside the one-finger tap, brush or eraser; during the gesture the drawn canvas is scaled on the UI thread (Reanimated), and the new view is drawn sharp on lift. Taps and strokes use the zoomed view, so they land where the child sees. A "whole picture" button (new `wholePicture` icon, `S.say.wholePicture` in every language) shows while zoomed. On in ColoringScreen and NumberScreen. docs/UX.md "Zoom". tools/store/tap.swift gains `pinch` (Option-drag in the Simulator).
- **Verified:** typecheck, lint, 1,853 tests (4 of them new, for the zoom maths). The colouring page still opens and draws normally in the iPad simulator. **Not yet verified: the pinch itself, the two-finger move, the button, and that one finger still paints after zooming.** The Mac screen was locked, so no simulated pinch could be sent. Needs a hands-on check (Simulator: hold Option and drag; or a TestFlight build on a real iPad and iPhone).
- **Next:** that check, then merge into main for 1.2 when the owner says. Stickers (1.3) after.


## 2027-01-01: TestFlight 1.2.0 (20) from `feature/zoom`
- **What:** the zoom branch (main's grown-ups card + pinch to zoom) archived as 1.2.0 build 20 (`app.json` version 1.2.0, buildNumber 20; Xcode `MARKETING_VERSION`/`CURRENT_PROJECT_VERSION`) and uploaded: "Upload succeeded". For the owner's hands-on zoom check only; 1.1.1 (19) stays the build in review.
- **Simulator check before it:** pinch zooms to 3× with sharp outlines, pinching in stops at the whole picture, one finger fills the right part while zoomed, filling unzoomed still works, the purple "whole picture" button shows. Not checked in the Simulator: the two-finger move (its Shift+Option moves the pretend fingers without touching) and the button's tap (the tap tool left Option held after a pinch, so clicks stopped landing). The canvas now also treats a touch on the button's spot as "whole picture", so the button works whichever view gets the touch.
- **Next (owner):** on a real iPad and iPhone: pinch, two-finger move, one-finger paint while zoomed, the purple button, and Color by Number.

## 2027-01-01: One finger slides the zoomed picture (`feature/zoom`)
- **Owner test of build 20:** pinch works; they wanted to move around with one finger (press, then move), not two.
- **Change:** src/features/coloring/ColoringCanvas.tsx: zoomed in, a bucket drag slides the picture (`slideOne`, starts past the tap's 24-point limit so a touch never both fills and slides); with the brush, pencil or eraser a press held still for `HOLD_MS` (0.4 s) then moved slides instead of painting (a timer marks the press as held; the stroke stays hidden until the finger moves, then shows if it paints). docs/UX.md "Zoom".
- **Verified in the iPad simulator:** pinch in; bucket one-finger drag slides the picture the right way; the purple button goes back to the whole picture; brush quick drag paints; brush press-hold-drag slides with nothing painted. Typecheck, lint, 1,853 tests. (Simulator gotcha: it loses keyboard focus, then simulated clicks vanish; activate it before each batch.)


## 2027-01-01: TestFlight 1.2.0 (21) and (22), `feature/zoom`
- **21:** the one-finger slide; "Upload succeeded". Its zoom limit may be 3× or 5× (MAX_ZOOM changed while it was archiving), so it is skipped.
- **22:** the one-finger slide and zoom up to 5× (owner 2027-01-01, was 3×); "Upload succeeded". The one to test.
- **Next (owner):** on iPad and iPhone: pinch to 5×, slide with one finger (bucket drag; press-hold-drag with brush, pencil, eraser), quick brush drag still paints, the purple button, Color by Number.
- **23:** zoom up to 8× (owner 2027-01-01 after trying 22: "max zoom still feels less"); "Upload succeeded". The one to test now.

## 2027-01-01: A drawing's lines stay smooth when zoomed in
- **Owner report:** after drawing and colouring, zooming in showed the lines "not smooth at all".
- **Why:** the drawing becomes a page through a 1000-pixel mask, and its lines were traced tightly (0.54 pixel), keeping every pixel step; at 8× each step is about 10 points.
- **Change:** `linesToPage` takes `lineTolerance` and `underLines`; Free Drawing traces its lines at 1.4 pixels (`LINE_TOLERANCE`, src/engine/drawing/drawingPage.ts) and grows each part 2 pixel rings under the lines (was 1), so the looser line edge never uncovers paper between paint and line. Photos unchanged. Same mask size, so no extra conversion time (the demo drawing: 192 ms in Node, 13 parts as before).
- **Verified:** rendered crops of the demo drawing at about 8× with every part coloured, compared with 2000- and 3000-pixel masks at several tolerances (resolution mattered far less than tolerance); smooth curves, no white slivers. Typecheck, lint, tests.
- **Note:** drawings finished before this keep their old lines (their pages are saved); new drawings get the smooth ones.

## 2027-01-01: Tiny spaces between lines can be coloured (branch `feature/small-spaces`)
- **Owner report:** on the betta, zoomed in, a small space beside the fin could not be coloured though its edges were closed.
- **Why:** the importers lock every space under about 7×7 units into one white `small-hole` shape (too small for a finger before zoom). 516 of 793 pages had 3,085 such spaces.
- **Change:** `openSmallHoles` (src/engine/coloring/smallHoles.ts) and `npm run lcw -- page open-holes`: each space of at least about 2×2 units becomes a `tiny-N` part (`small: true`) in `small-hole`'s place; eye shines and specks stay white. Run on every page: **204 pages, 630 tiny parts**; 2,446 spaces left white (1,587 specks under 2×2 units, the rest eye shines, checked on renders). Old ids and page versions unchanged. validatePage lets `tiny-` parts down to `TINY_MIN_AREA` and leaves them out of the region limit; hitTest picks a bigger part before a tiny one for a tap on a line; Color by Number's and Magic Reveal's part lists (`colourableIds`) and the games' picture colours leave them out (white, as before); completion already ignored small parts; the SVG importer keeps `tiny-` as small; `pack build` folds them back for apps before 1.2 (docs/CONTENT_DELIVERY.md). docs/ARTWORK_PIPELINE.md, CLAUDE.md.
- **Verified:** renders of the betta (fin space now a part, eye shine white), a pig, a cauldron and a bird (only eye shines left white), the flower, space and unicorn pages with the most new parts; hitTest on the real betta (inside the space: `tiny-1`; on the line beside it: the big fin part); 793/793 pages valid; typecheck, lint, 1,858 tests. Simulator taps were too imprecise near the spot to count as a check.


## 2027-01-01: TestFlight 1.2.0 (24) from `feature/small-spaces`
- main's zoom (8×, one-finger slide) plus smooth drawing lines and tiny colourable spaces; "Upload succeeded".
- **Next (owner):** the betta's space by the fin takes colour when zoomed; a new drawing's lines look smooth when zoomed.

## 2027-01-01: Sliding the zoomed picture follows the finger smoothly (branch `feature/small-spaces`)
- **Owner report (build 24):** zooming felt smooth, but sliding the zoomed picture with a finger was jerky.
- **Why:** every move went through the JavaScript thread before the picture moved; when a finger lifted, the picture could jump back for a moment while the new view was drawn; a drag started by jumping the distance already moved (24 points with the bucket); and the canvas ended at the card's edges, so a slide showed empty card until the finger lifted.
- **Change (src/features/coloring/ColoringCanvas.tsx):** pinch, two-finger move and the bucket's one-finger slide now run on the UI thread (worklets; `zoomAbout`, `clampZoom`, `pinchView`, `isZoomed` carry a `'worklet'` directive, the engine stays pure TS). The picture shows the live view (`sLive`) against the drawn one (`sDrawn`) until the canvas has drawn the new view, so nothing jumps on lift. Drags count from where they start moving the picture. Zoomed in, the page canvas reaches a quarter of the card past each edge. The brush and eraser still decide on the JS thread whether a press paints or slides.
- **Verified (iPad simulator, dev build):** pinch to zoom; a bucket drag slides the picture with the newly shown edge already drawn mid-drag (screenshot during the drag) and it stays put after the lift; a bucket tap then fills the right part. Typecheck, lint, 1,858 tests. Not checked: the brush's press-and-hold slide (my simulated taps did not reach the tool rail) and how smooth it feels on a real iPad.

## 2027-01-01: TestFlight 1.2.0 (25) from `feature/small-spaces`
- Build 24 plus the smooth slide; "Upload succeeded". (The first try stopped with a full disk; two of Claude's own build-cache folders were deleted with the owner's OK.)
- **Next (owner):** zoomed in, a bucket slide follows the finger with no empty edges and no jump on lift; the brush's press-and-hold slide.

## 2027-01-02: Finished pictures make a little move (branch `feature/picture-moves`)
- **Owner:** "lets do it" (picture animations after a finish, learnt from a drawing app). Built as Option A: the theme's move where one fits, the happy dance for the rest (docs/UX.md "Picture moves").
- **Change:** `src/engine/motion/pictureMotion.ts` (8 moves, pure maths, worklets), `src/features/coloring/PictureMotion.tsx` (plays a move when the confetti plays), `Theme.motion` (a plain string, unknown names dance) set for 9 themes in content/themes.json; wired into all ten activities (docs/CONTENT_DELIVERY.md for packs).
- **Verified:** tests for every move (at rest at both ends, gentle, no jumps, under 2 s) and the fallback; typecheck, lint, 1,876 tests. iPad simulator (Reduce Motion switched off for the check, then back on): a Trace finish on the koi swims across and back, tilting, and settles (eight frames over 2 s). Not yet seen on screen: the other seven moves, and the games' wave.
- **Owner (simulator):** could not see the moves (the simulator had Reduce Motion on, which turns them off by design). The moves were then made about half as big again (the fish swims a fifth of the picture's width, the dance hops higher), still within the tests' limits.
- **TestFlight 1.2.0 (26)** from this branch, for the owner to try on the iPad.
- **Next:** owner tries it on a build; tune the size of the moves if they feel too small or too big.

## 2027-01-02: "Move again" button (branch `feature/picture-moves`)
- **Owner:** "add a tap button to replay the move". After the first move, a yellow button in the picture's top-left corner plays it again (`replayable` on PictureMotionView; six single-picture activities; a new `moveAgain` icon; `S.say.moveAgain` in 8 languages). Puzzle's finished picture now passes touches to it (`box-none`).
- **Why the owner saw nothing in the simulator:** it still had Reduce Motion on (the `defaults write` had not reached the app; a debug log showed `reduceMotion: true`), so the finish skipped confetti and the move as designed. Fixed by restarting the simulator.
- **Verified (iPad simulator, Reduce Motion off after a restart):** a Trace finish on the koi plays the confetti and the swim, the button appears, and a tap on it swims the koi right and left again while the button stays put. Typecheck, lint, 1,876 tests.
- **TestFlight 1.2.0 (27)** from this branch, with the button.

## 2027-01-02: Picture moves ship in 1.2
- Owner: "ship moves in 1.2". Merged into main (`0a04bb3`) with the move-again button; plan (docs/GROWTH_PLAN.md) and 1.2's What's New (docs/ASO.md) updated. Plan also gained time-lapse, easiest first and a daily time limit for 1.3, a left-handed layout for 1.4 (D22).

## 2027-01-02: Plan: two-week release train, localisation; new name for 1.2
- Owner: a **two-week release train** (docs/GROWTH_PLAN.md Move 3, D23) and **localise the store and add languages** (Move 6: the 9 ready listings once Apple fixes the name error, the owner contacts Apple; six new app languages in 1.5).
- Owner: 1.2's store name becomes **"Little Color World: Coloring"**, subtitle **"Kids & Toddler Games, No Ads"**, new keywords (docs/ASO.md).

## 2027-01-03: Website refresh (committed, not published)
- After reading littlelinesapp.com (docs/COMPETITORS.md): **"Made by little artists"**, two slowly drifting rows of 20 pictures parents shared with their yes (originals stay local in `store/ugc/`, gitignored; web copies carry no photo data); the app's **Sunny Meadow backdrop** behind the page with the app's **seasons** on their dates (`tools/site/backdrop.template.js` → `site/backdrop.js`, `?season=<id>|none` to preview); the **title** in the app's letter colours and outline, with the season's touch; **"Take a look"** now steps through one screenshot at a time as the page scrolls, instead of a sideways scrollbar; **Nunito** (OFL, self-hosted, 39 KB Latin subset) for browsers without Apple's rounded font.
- Removed the "8 activities in one app" and "See it in action" sections (owner); the video files stay in `site/media/`.
- Verified in Chrome at desktop and 500 px widths: each season forced, the strip drifting, steps changing on scroll and on dot taps, Nunito loaded, no console errors. **Not yet checked:** a real iPhone; Reduce Motion; hover pause on touch.
- **Next:** owner's OK to publish (copy `site/` to the GitHub Pages site).

## 2027-01-03: Website layout after littlelinesapp.com, published
- Top bar that stays while scrolling (icon and name, Activities / Parents / Help, a language menu, Download), see-through at the top and solid once the page moves (always solid on phones).
- Side-by-side hero: words on the left, the app on the right on an iPad and two iPhones (colouring, the picture library, Color by Number), each language's own screens cut from its store screenshots (`--hero`, `HERO_*` boxes in tools/site/build.py). Promise tags smaller, no ticks, two lines.
- Parents' reasons as two feature rows ("For parents", "For little ones"); the "600+ pictures in 18 themes" section folded into the pictures step of "Take a look" (theme names as a line there, hidden on phones).
- Font: **Fredoka** (OFL, self-hosted 29 KB Latin subset) replaces Nunito for browsers without Apple's SF Pro Rounded. New strings in all 8 languages written by Claude (a native check would help).
- Verified: Chrome at 1512 px and 500 px, and Safari on the iPhone 15 simulator (hero, Take a look, For parents, Help), no console errors.

