# Roadmap and Milestones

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
| D16 | Word Search as a new mode? (owner idea 2026-12-25: "word search with simple 3 words and we can color them in the pattern") | **Logged, not started; after the iPhone release.** Proposal (Claude, 2026-12-25): a *picture* word search for 4–5 year olds: 3 short words, each with its picture as the clue, in a 4×4 or 5×5 grid of big letters, across and down only; dragging over a word paints it in the chosen colour or pattern, and the next word's first letter glows after a pause. Nothing is ever marked wrong. To decide before building: languages (works in the Latin-alphabet languages and Japanese kana; Korean and Chinese do not fit a letter grid: hide the mode there or use English words with picture clues), and where it goes on Home (a ninth tile changes the iPad layout for the first time). Alternatives raised: I spy, simple mazes, sort by colour. |
| D17 | A Print button for the blank page? (user feedback 2026-12-28: "kids eventually get bored of coloring on screen, but still love coloring on paper") | ✅ **Decided 2026-12-28 (owner): My Pages only**, for now (built, docs/UX.md "My Pages"). Built-in pictures stay unprintable until the sellers agree. Printing hands out a clean copy of the line art (and iOS's print dialog can save it as a PDF), which several pack licences restrict ("physical products only", "no digital version"; art/PROVENANCE.md). Plan: the owner asks each seller about printing single pages at home for the family's own use; only packs that agree get a per-pack `printable` flag. Native print dialog (`expo-print`, needs a build), behind the parental gate. The coloured picture can already be printed today: camera → Photos → print. |
| D18 | Can parents add their own pages (a photo of a child's drawing or a colouring sheet)? (owner idea 2026-12-28) | ✅ **Decided and built 2026-12-28 (owner): yes, "My Pages", first in the Color catalog; photos and camera; Print for its pages (blank).** On branch `feature/my-pages`, not on main until released. **Safeguards (owner, same day, after second thoughts about user-generated content in a kids' app):** off by default (Settings switch), Delete all, an App Review note and privacy wording, and never shown in screenshots or marketing (docs/ASO.md "My Pages release checklist"). See docs/UX.md "My Pages". Trial on 10 of the owner's photos (docs/PROGRESS.md). Good on marker, pen and clear pencil drawings, including crayon already in them; poor on sheets already heavily coloured in, on shapes the child left open, and on faint pencil on creased paper. On-device conversion of a photo into colourable regions: even out lighting, threshold the lines, close small gaps so paint cannot leak, find and trace each enclosed area, drop specks. Pure TS (`src/engine/photoPage/`), so it can run in the app; nothing leaves the device and the iOS photo picker needs no library permission. Import behind the parental gate; pages kept in a "My Pages" theme. Decide after the trial on the owner's photos whether the results are good enough to build. |
