# Roadmap and Milestones

**Six-month goal (owner 2026-12-30): the #1 coloring app for kids by end of June 2027.** The plan, release rhythm and scoreboards are in docs/GROWTH_PLAN.md; the releases below follow its section 3.

Each milestone ends with: `npm run typecheck && npm run lint && npm test` all green, a manual check on the iPad simulator (and on a real iPad once available), and PROGRESS.md updated. Nothing counts as done without verification.

## v1 scope (decided 2026-11-03, owner)
**Revised 2026-11-14 (owner), after App Review rejected the first submission under guideline 4.3 (spam / duplicate apps):** v1 also ships **Trace and Color** (A–Z, a–z, 0–9 and shapes, each traced then coloured), so the app is more than a tap-to-fill catalog of stock clipart. Spoken letter names come in a later update. Progress: PROGRESS.md.

**Originally, v1 shipped Tap to Color only**: 425 pages in 10 themes, with the paint bucket, brush, pencil and eraser; plain, glitter, pattern and rainbow paints; undo/redo; autosave; the camera to Photos; and celebrations. Trace and Color, Free Drawing, My Creations, Stickers, the Parents area and New Pictures follow in later updates (Phase 4 onward), one at a time. Their routes stay as labelled "Coming soon" placeholders that the home screen does not link to.

**Trace and Color in v1: done 2026-11-23** (72 items, PROGRESS.md). Still open for it: a real-iPad try with a child's finger, and spoken letter names (later update).

**Release checklist for v1** (Phase 7, trimmed to this scope):
- [x] Parental gate before every link out of the app (the "Open Settings" button), 2026-11-03.
- [x] App icon (2026-11-03).
- [ ] **Owner:** confirm each clipart pack's licence allows a paid app (art/PROVENANCE.md "to be confirmed"), plus the camera and tool pictures (Icons8 style).
- [ ] Real-iPad test pass: every tool and paint, autosave after killing the app, camera save and the denied-Photos path, airplane mode.
- [ ] Performance on the lowest supported iPad (D2): tap-to-fill under 100 ms, launch time, memory with large pages.
- [ ] Accessibility pass (VoiceOver labels, Reduce Motion).
- [ ] Network audit of the release build: zero requests.
- [x] Privacy policy and support pages live on GitHub Pages (2026-11-03, `site/`, docs/ASO.md).
- [ ] Age rating and Kids Category (Made for Kids, 5 and under) in App Store Connect.
- [x] App Store listing text, 10 iPad 13" screenshots and an app preview video (2026-11-03, docs/ASO.md; text and screenshots 02, 03, 07, 10 updated for Trace and Color 2026-11-23).
- [ ] **Owner:** fill in the "Notes for App Review" (docs/ASO.md) before resubmitting. **Owner:** clipart licences must also cover marketing use; check the name is free.
- [ ] TestFlight build, then submission.

## Phase 0: Foundation
| # | Milestone | Done when |
|---|---|---|
| 0.1 | Expo SDK 58 app (TypeScript strict), Expo Router, ESLint + Prettier, Jest (jest-expo) | `typecheck/lint/test` scripts pass; app boots on the iPad simulator |
| 0.2 | **Spike:** Skia canvas + RNGH 3 tap + Reanimated in Expo Go | A tap on a Skia shape changes its color on the simulator. If this fails, fall back to SDK 57 |
| 0.3 | App config: landscape-only, `requireFullScreen`, iPad-only (`supportsTablet`, `isTabletOnly`), no permissions | Verified in the generated Info.plist (prebuild dry run) |
| 0.4 | Design system tokens + `BigButton`, `Card`, `IconButton`, `Swatch` | Rendered on a dev-only "kitchen sink" screen |
| 0.5 | Route skeleton for all 10 screens with clearly labelled "Coming soon · Phase N" placeholders | Navigation works; depth ≤ 3 |
| 0.6 | SQLite client + migration runner + `meta` and `artwork` tables | Migration tests pass; DB opens at startup |

## Phase 1: First dinosaur page (first technical goal)
| # | Milestone | Done when |
|---|---|---|
| 1.1 | `src/engine/geometry`: path parser (M L H V C S Q T A Z), flattening, bounds, point-in-polygon (nonzero + evenodd), distance-to-polyline | Unit tests, including holes and curves |
| 1.2 | Content schema (zod) + one hand-authored dinosaur page JSON (about 12–18 regions) | Page validates; test covers it |
| 1.3 | History reducer: fill, erase, reset, undo, redo, limit 100, redo cleared on a new action | Unit tests, including 60 consecutive undos |
| 1.4 | Hit testing with view transform + outline tolerance | Unit tests using real dinosaur coordinates |
| 1.5 | Skia renderer: regions + outline Picture on top; solid fills | Visual check on the simulator |
| 1.6 | Coloring screen: Back, Undo, Redo, Eraser, Reset (hold to confirm), palette | Manual test script passes |
| 1.7 | Autosave (debounced + blur + background) and restore | Integration test with the repository; manual kill/relaunch test |

## Phase 2: Rich fills
Gradients (linear, radial, rainbow presets), 8 patterns, 4 textures, fill-type rail, fill animation, palette per age band, renderer performance pass.
- ✅ 2026-11-02: palette tabs (48 colours, 8 patterns in the chosen colour, 12 rainbows), linear gradients, the pattern shader, a star pop and light haptic on every fill, a star shower and success haptic when the whole picture is coloured, and a camera that snapshots the artwork, previews it and saves it to Photos.
- Still open: radial gradients, textures, fill animation, palette per age band, renderer performance pass on the lowest supported iPad.

## Phase 3: Content
Pipeline CLI (import, validate, preview, review), theme gallery, page selection, at least 30 curated pages across 4+ themes, lazy loading.

## Phase 4: Activities and rewards
Trace and Color (guided paths, tolerance, positive feedback), Free Drawing (brushes, crayon, sizes, stroke eraser, undo/redo, save), My Creations gallery + thumbnails, stickers + album, gentle achievements, completion celebration.

**Color by Number (planned, D12).** Milestones, in order:
| # | Milestone | Done when |
|---|---|---|
| 4.CN1 ✅ 2026-11-26 | Target colours in the page data: each numbered part gets a colour from a small per-page palette (4–6 plain colours); tiny parts are pre-coloured; a label point inside each part for its number | Schema + validator tests; one hand-picked page validates |
| 4.CN2 ✅ 2026-11-26 | Colour-picking tool for the owner: pick a part's colour, see the finished picture, write it into the page | Owner picks colours for one page end to end |
| 4.CN3 ✅ 2026-11-26 | Color by Number screen: plain numbers on the parts, 4–6 numbered paints, tap to fill, undo, reference picture (tap to enlarge), glow for the picked number, confetti + side-by-side on finish; autosave | Engine tests (matching, finish) + manual test on the iPad simulator |
| 4.CN4 (tile ✅, 49 pictures drafted 2026-11-26, owner review pending) | Home tile and picture list; starter set of about 20–30 pages with hand-picked colours | Pages valid; owner review |

**Magic Reveal and Dot to Dot (owner request 2026-11-28).** Both reuse the Color by Number pictures' colours, so they need no new artwork.
| # | Milestone | Done when |
|---|---|---|
| 4.MR1 ✅ 2026-11-28 | Magic Reveal: home tile, picture list (first the Color by Number pictures; own pictures since 4.MR3), rub-to-reveal screen with soft edges, finish at 85% of the drawing uncovered, confetti | Engine tests (cells, rubbing, finish) + screenshots on the iPad simulator |
| 4.DD1 ✅ 2026-11-28 | Dot to Dot: dots traced from each picture's silhouette by `npm run lcw -- dots add`, 20 pictures (10–14 dots), home tile, picture list with a ghost of each picture, join by drag or tap, picture fades in, "Color it!" | Engine + content tests (each item finishable) + screenshots on the iPad simulator |
| 4.MR2 / 4.DD2 ✅ 2026-11-28 | Progress saved for both (owner: "saving and tick is needed"), checks on finished pictures in both lists; Home in two rows at the original tile size | Repository tests + finished games played by touch in the simulator show their checks |
| 4.MR3 ✅ 2026-11-28 | Magic Reveal gets its own 24 pictures with hand-picked colours (content/reveal.json), shown blank in the list; Dot to Dot saves only finished pictures | Content tests + screenshots |
| 4.MR4 / 4.DD3 | Owner tries both on a real iPad with a child; decide whether to add more Dot to Dot pictures | Owner feedback |

**Picture games (owner request 2026-11-29).**
| # | Milestone | Done when |
|---|---|---|
| 4.PG1 ✅ 2026-11-29 | Shadow Match, Memory Pairs and Picture Puzzle, each with a Home tile; Home in two rows of four | Engine tests (dealing, matching, snapping) + screenshots on the iPad simulator |
| 4.PG2 | Owner plays all three by touch (dragging and flipping were not tried here); decide sizes (Shadow Match 3 pictures, Memory 4 pairs) and whether to offer harder levels | Owner feedback |

## Phase 5: Remote content
Manifest + pack format, signed manifest, downloader with staging, checksums, and validation, atomic install, registry merge, New Pictures screen, publishing CLI. Requires a hosting decision.

## Phase 6: Procedural variations
Seeded PRNG (for example, mulberry32), compatible asset slots (character × accessory × background), region-ID namespacing (`char.body`, `acc.hat.band`), saved seeds, duplicate reduction by seed+combo hash. Determinism tests.

## Phase 7: Release
Real-device profiling (lowest supported iPad), memory and launch-time budget, accessibility pass, network audit of the release build, privacy policy, App Store Kids Category review, age rating, screenshots, TestFlight, submission.

## Open decisions
| # | Question | Default if no answer |
|---|---|---|
| D1 | Expo SDK 58 (recommended) or 57 | ✅ **Decided 2026-10-17: latest (SDK 58)** |
| D2 | Minimum iPadOS version and lowest supported iPad (affects testing device) | iPadOS 17 or later; test on iPad 9th gen (A13) or 10th gen (A14) |
| D3 | Apple Developer Program ($99/yr) is required for device testing beyond 7 days, TestFlight, and release. Enrolled? | ✅ **Enrolled** |
| D4 | Content hosting for Phase 5 | ✅ **Decided 2026-11-13 (owner): Firebase Hosting**, project `littlecolorworld-content`, at `littlecolorworld-content.web.app` (no app SDK). Spark (free) plan caps downloads at about 360 MB/day; move to Blaze with a budget alert as installs grow. A custom domain would need an app update to switch to later. |
| D5 | Signed manifest (Ed25519) | ✅ Yes, built 2026-11-13. The production key is created by the owner with `npm run lcw -- pack keygen` (Keychain) |
| D6 | "Freehand stroke erasing" on coloring pages: is a freehand marker layer on coloring pages wanted, or only in Free Drawing? | **Decided 2026-10-31 (owner): yes.** Coloring pages have a brush with three thicknesses. Strokes stay inside the region they start in. The region eraser clears a region's fill and its strokes. **2026-11-02:** dragging the eraser rubs out brush paint only (eraser strokes). |
| D7 | How do new pictures arrive? | ✅ **Revised 2026-11-13 (owner): automatic.** One check per app launch while the app is open; new packs download, verify and install by themselves and appear first in the theme picker with a NEW badge. Never in the background, no identifiers sent. (Was 2026-10-17: only after a tap in an ungated New Pictures screen.) || D8 | Persist undo history across app restarts? | No (fills persist; history is session-only) |
| D9 | Bundle identifier / app name availability on the App Store | `app.littlecolorworld.ios` (check availability) |
| D11 | What is in v1? | ✅ **Decided 2026-11-03 (owner): Tap to Color only**, then add the other activities in updates. See "v1 scope" above. |
| D10 | Saving a picture to Photos: parent-gated, or the child's choice? | ✅ **Decided 2026-11-02 (owner): no gate.** The child taps the camera, sees the preview and taps ✓ to save. iOS asks once for add-only Photos access (the app can never read the library). |
| D12 | Color by Number: how is it scored, who is it for, where do the colours come from, where does it live? | ✅ **Decided 2026-11-26 (owner):** no grading (always-positive finish, a wrong colour still fills); for every age (plain numbers on the picture (first built in colour dots, changed 2026-11-26), matching parts glow softly once a paint is picked, no setting); colours hand-picked for a starter set of about 20–30 pictures; its own "Color by Number" home tile. See docs/UX.md "Color by Number". |
| D13 | Localisation: which languages, and is there an in-app language picker? | ✅ **Decided 2026-12-06 (owner):** all of them in the next update: listings for English (U.K., Australia), Spanish (Mexico), German, French, Portuguese (Brazil), Japanese, Korean, Traditional Chinese, and the app itself in the same languages. Native-speaker check for each before it ships; a language not checked in time waits for the following update. The owner writes What's New in every language each update (drafted by Claude in `tools/store/listings.py`). No in-app picker: the app follows the iPad and iOS's per-app language setting. Mainland China later (ICP filing). Picture names stay English for now. **Revised 2026-12-14 (owner): ship every language with 1.0.1 without waiting for the native checks; checks follow and fixes go into later updates.** |
| D14 | Seasonal backdrops: can the look change for festivals without an app update? | ✅ **Decided 2026-12-08 (owner):** yes for the backdrop and the Home title's decoration, as signed data in the content manifest (docs/CONTENT_DELIVERY.md "Seasons"); the home-screen app icon cannot change without a build. Christmas (Snowy Meadow), Chinese New Year (Lantern Sky) and Halloween (Pumpkin Patch) built in; Diwali left out. Shown in every country. |
| D15 | Can downloads add pictures to the activities besides Color? | ✅ **Decided 2026-12-09 (owner):** yes. Packs carry Color by Number, Dot to Dot, Magic Reveal, Puzzle and Trace entries, for new pages or ones the app has; they appear first with a NEW badge (docs/CONTENT_DELIVERY.md). |
| D16 | Word Search as a new mode? (owner idea 2026-12-25: "word search with simple 3 words and we can color them in the pattern") | ✅ **Designed 2026-12-28 (owner), not built yet.** A *picture* word search, a matching game rather than reading.<br>**A round:** three pictures from the app's art with their words under them; a 4×4 grid of big letters (5×5 later), words across and down only; the child drags over a word and it is painted in the paint they picked (the colour-mode balls: plain, glitter, patterns, rainbow); the found word's picture bounces and fills with colour; all three found gives confetti and a "colour it" link to one of the pictures.<br>**Never frustrating:** a wrong drag just fades, nothing is marked wrong, no timer; after a pause, the first letter of an unfound word glows. Rounds are themed (animals, food, vehicles, space).<br>**Safety:** the puzzle maker checks every row and column against a blocked-word list and uses gentle filler letters.<br>**Languages:** English, Spanish, German, French, Portuguese and Japanese kana; hidden in Korean and Chinese until a letter-friendly version exists. Word lists per language, native-speaker checked.<br>**Home:** two rows of five tiles.<br>**Build:** on its own branch (pure engine with tests, screens, a content script). |
| D19 | Free Drawing: how does it work and where does it go? (owner's child asked 2026-12-28: "free drawing and then color") | ✅ **Decided and built 2026-12-28 (owner), merged to main the same day:** draw with a pen, tap ✓, and the drawing becomes a page to colour (the converter from D18, as plain code). A ninth Home tile, with Home in three rows of three. Drawings autosave, can be saved to Photos, and stay in a grid on /draw. Migration 5 is the `drawing` table, now on main; **the My Pages branch must renumber its `own_page` migration to 6** before it merges. |
| D20 | Parents asked (2027-01-01) for zoom while colouring and a reward system. | ✅ **Decided 2027-01-01 (owner):** pinch-to-zoom in 1.2 (two fingers zoom and move, 1×–8× (owner raised it from 3× to 5× to 8× the same day), one finger slides the zoomed picture (bucket drag, or press-hold-drag with the brush, pencil or eraser), a "whole picture" button, opens at 1×); stickers in 1.3 (every finished picture becomes a sticker in a "My Stickers" album; never withheld, random or tied to days; no empty slots or counts). My Pages moves to 1.4. Briefs in docs/GROWTH_PLAN.md's log. |
| D21 | A new drawing app's listing (2027-01-02) sells ending screen time calmly, and gives parents a question to ask. | ✅ **Decided 2027-01-02 (owner: "take all the best things that are applicable"):** in 1.3 beside stickers, **Time to stop** (grown-up picks 10/15/20 minutes behind the gate; the session winds down by itself, the picture is kept; no countdown or score the child sees) and an **"Ask me" line** for the grown-up on finishing a picture. The 1.2 description and What's New are rewritten in the same shape (docs/ASO.md). |
| D22 | Little Lines (closest competitor, 2027-01-02) has a time-lapse of each picture, pictures ordered easy to hard, a left-handed layout and a daily time limit. | ✅ **Decided 2027-01-02 (owner):** in 1.3, a **time-lapse** replay of a finished picture built from the saved commands (no bitmaps, CLAUDE.md), **easiest first** ordering within each theme by part count, and a **daily time limit** folded into Time to stop (behind the gate); in 1.4, a **left-handed layout** switch. Not planned yet: a spoken voice, a profile per child. |
| D23 | How often to release, and the store listing still only in English. | ✅ **Decided 2027-01-02 (owner):** a **two-week release train** (every other Monday; whatever is tested ships; ★ big-story releases get new screenshots and videos every 4–6 weeks). The features planned in D20–D22 move to the trains in docs/GROWTH_PLAN.md Move 3 (stickers 1.3, time-lapse and Time to stop 1.4, left-handed 1.5). **Localise the store** as soon as Apple fixes the name error, and add **six app languages** in 1.5 (Italian, Dutch, Polish, Swedish, Turkish, Indonesian), Move 6. |

