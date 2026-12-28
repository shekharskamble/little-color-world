# Little Color World — Product Definition

## One-line pitch
A calm, premium, offline-first coloring and creative activity app for children aged 2–5, sold as a one-time US$0.99 purchase with no ads, accounts, tracking, or in-app purchases.

## Audience
| Group | Needs |
|---|---|
| Children 2–3 | Very large regions, tap-to-fill, no reading, forgiving touch, instant feedback, no failure states. |
| Children 4–5 | Richer fills (gradients, patterns, textures), tracing letters/numbers/shapes, free drawing, sticker collecting. |
| Parents | Trust: no ads, no data collection, no surprise network use, no purchases. Settings behind a parental gate. |

## Platforms
- **v1:** iPadOS, landscape only, full screen (no Split View). iPadOS 26 no longer guarantees either (Apple deprecated `UIRequiresFullScreen`), so if the app is shown upright it covers itself with a "turn me sideways" picture (docs/UX.md).
- **Later:** iPhone (landscape), Android tablets.

## Business model
- Paid upfront, US$0.99 initially.
- No advertising, subscriptions, IAP, accounts, social features, or third-party analytics.
- New content ships as free downloadable packs (data + artwork only) or via App Store updates.

## Core activities
1. **Tap to Color:** tap a region to fill it with the selected solid color, gradient, pattern, or texture.
2. **Trace and Color:** follow the dotted outline round a picture, then color it (owner 2026-11-29; letters, numbers and shapes are kept but hidden).
3. **Free Drawing:** finger drawing with brushes, crayon effects, sizes, stroke eraser, and undo/redo.
4. **My Creations:** gallery of saved and in-progress artwork.
5. **Stickers:** gentle, non-competitive rewards collected in a personal album.
6. **Color by Number** (planned, owner decision 2026-11-26): a picture with a number in each part and a coloured reference picture; the child fills each part with the paint that has its number. Plain colours only, tap to fill, no grading (see docs/UX.md "Color by Number").
7. **Magic Reveal** (built 2026-11-28, owner request): a blank colouring page; rubbing a finger over it paints the picture's colours in. Its own pictures, kept a surprise. No precision needed, so it suits the youngest (see docs/UX.md "Magic Reveal").
8. **Dot to Dot** (built 2026-11-28, owner request): numbered dots round a picture's outline, joined in order by dragging or tapping; closing the shape shows the picture in colour, then it can be coloured (see docs/UX.md "Dot to Dot").
9. **Shadow Match, Memory Pairs and Picture Puzzle** (built 2026-11-29, owner request): picture games with the Color by Number pictures: drag pictures onto their shadows, find matching card pairs, put a picture back together from 4–9 pieces (see docs/UX.md "Picture games").
10. **My Pages** (built 2026-12-28, owner request, ROADMAP D18): a grown-up takes or picks a photo of the child's drawing or a blank colouring sheet, and the app turns it into a colourable page on the device. My Pages pages can be printed (blank); built-in pictures cannot (licences, ROADMAP D17). See docs/UX.md "My Pages".

## Non-goals (explicit)
- Leaderboards, daily streaks, timers, forced progression, loot-box-style rewards.
- Runtime AI generation. AI is used only during content creation, by the developer.
- Cloud sync, accounts, multi-device profiles (v1).
- Executable remote code (no OTA JavaScript updates).

**Release plan (owner, 2026-11-03, revised 2026-11-14):** v1 ships activities 1 and 2, Tap to Color and Trace and Color (A–Z, a–z, 0–9 and 10 shapes; spoken letter names later). Trace and Color was moved into v1 after App Review rejected a colouring-only first submission under guideline 4.3. Activities 3–5 arrive in later free updates (docs/ROADMAP.md "v1 scope").

## Success criteria for v1 release
- At least 60 curated pages across 6 or more themes, all validated by the pipeline.
- Every installed activity works in airplane mode.
- The only network request is one check for new pictures each time the app opens (decision D7, revised 2026-11-13): plain downloads of public, signed files from our own content host. Nothing about the child or the device is sent, nothing runs in the background, and the app works fully offline.
- Apple Kids Category approved with the “Data Not Collected” privacy label.
- Tap-to-fill responds in under 100 ms (one or two frames) on the lowest supported iPad.

## Open product decisions
See [ROADMAP.md](ROADMAP.md#open-decisions).
