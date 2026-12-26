# iPhone support (branch `iphone`, started 2026-12-24)

Goal: the same app on iPhone, landscape only, one purchase for iPad and iPhone (universal app). The iPad stays exactly
as it is. Reason: the App Store never shows iPad-only apps in iPhone searches, where most parents look.

## Audit (2026-12-24)
Development build with `TARGETED_DEVICE_FAMILY = "1,2"`, no other change, on two simulators:
- **iPhone 17 Pro** (iOS 26.2): about 874 × 402 points in landscape, Dynamic Island on one side.
- **iPhone SE (3rd gen)** (iOS 18.3): 667 × 375 points, the smallest supported screen.

The iPad layout assumes roughly 1000+ points of height; a phone in landscape has 375–440. Everything sized in fixed
points (80 pt buttons, 88 pt title, 24 pt padding) eats most of the height.

| Screen | What breaks | Proposed fix |
|---|---|---|
| **Home** | The 88 pt title takes most of the height; the eight tiles collapse into empty pills (17 Pro) or overflow (SE: Memory Pairs grows across the screen). | Compact title (about 44 pt); tiles sized from the height left, 4 × 2, pictures kept. |
| **Color list** (themes) | Cards so flat the covers vanish; names cut to "Chr…", "C…" (the name pill is iPad-sized). | Picker sizing for short screens (2 rows + a peek, 4 across), smaller pill and label. |
| **Picture lists** (a theme, Color by Number, Dot to Dot, Magic Reveal, Puzzle, Trace) | Work, but cards are very flat with tiny pictures; the heading takes a lot of height. | Same picker sizing; smaller heading. |
| **Colouring** | Only 3 paints and 3 tools fit in their columns; the 80 pt top buttons and title squeeze the picture. | Compact tool panel (smaller swatches, more per column, scrolling paints), smaller top bar. |
| **Color by Number** | The third paint is pushed off the bottom of the screen. | Paint chips smaller and in two columns when short. |
| **Shadow Match** | Pictures and shadows tiny; the title and the green next button run off the right edge. | Size the cards from the play area; shrink the title row. |
| **Puzzle, Memory Pairs, Trace** | Titles run into or past the buttons on the right ("Piglet and Cupca…", restart button cut). | Title shrinks to fit between the buttons; smaller size picker. |
| **Dot to Dot, Magic Reveal** | Usable; only the top bar is too big. | Compact top bar. |
| **Settings** | Cards run past the bottom (it scrolls); fine once the top is smaller. | Compact header. |

Contact sheets of every screen were made from the simulators (not kept in the repo).

**Also found:** the Settings text "Activities stay quiet" was wrong since 1.0.1 (music now plays softer in
activities). Fixed in all eight languages on this branch; ships with the next version.

## Approach
1. One "compact" size class when the window is short (height under about 600 points, which is every phone in
   landscape and no iPad): smaller buttons (at least 48 pt for small fingers; Apple's minimum is 44), smaller titles, tighter padding.
   A single hook decides it, so the iPad keeps its current sizes untouched.
2. Fix the screens in the order above (Home, pickers, colouring first: what a child sees first).
3. Check every screen on the 17 Pro and SE simulators after each step, and the iPad 13" for no change.
4. Then: `app.json` `isTabletOnly: false` (so a prebuild keeps iPhone), iPhone 6.9" screenshots, TestFlight on the
   owner's phone, release as 1.1 with the new keywords (docs/ASO.md).

## Status
**Step 1 (2026-12-24): compact mode, Home and the picture lists.** `src/ui/compact.ts` decides compact (window under
600 points tall). In compact: screen padding 10 (was 24), round buttons at 68% (at least 48 pt), titles about half size,
smaller NEW and done badges, a shared `HeaderSpacer` the width of the back button. Home measures the space under the
title and fits two rows of four tiles whose frames scale with them (`compactTileWidth`). The picture lists show one full
row and part of the next (`pickerCardSize(…, compact)`), flattening the cards slightly when a row would land exactly on
the bottom edge, so a strip always peeks; compact catalog cards have a thinner frame and a smaller name pill.

Verified: on the iPhone 17 Pro and SE simulators, Home shows all eight tiles with their pictures and every list shows
big cards with the theme names readable. `pickerLayout.test.ts` covers five phone sizes. **iPad unchanged:** every
screen captured on the iPad Pro 13" before and after (Reduce Motion on, so the snow stands still) and compared pixel by
pixel: 11 identical; Memory Pairs, Puzzle and Shadow Match differ only in the pictures they shuffle in, with identical
layout.

**Step 2 (2026-12-24): phone layouts for Colouring, Color by Number, Shadow Match and Memory Pairs.** Owner chose the
"side rails" direction from mock-ups (https://claude.ai/artifact/2qVSFW4JbNDhPPdasLNwbi): no title bar on phone, every
round button 48 pt (`RAIL_BUTTON`, IconButton `compactDiameter`), back and history on the left, what you play with on
the right, the name shown briefly on opening (`TitleFlash`).
- **Colouring:** left column back, camera, undo, redo, reset; picture full height; `PaletteCompact` on the right (a
  scrolling board of paint balls and the four tools; plain/glitter/pattern/rainbow and brush sizes open from a style
  button, closing on any pick). The iPad `Palette` is untouched.
- **Color by Number:** back, undo, reset on the left; the finished picture and number paints (two columns) on the right.
- **Shadow Match:** back and a vertical 3/4/5 picker on the left, next on the right; the cards use the full height.
- **Memory Pairs:** back and restart left, a vertical 8/12/16 picker right; with the full height `memoryGrid` picks the
  wide grids (8 × 2 for 16 cards).

Verified on the 17 Pro and SE simulators (screens captured). iPad: all 14 screens re-captured and compared with the
reference: 11 pixel-identical, and Memory Pairs, Shadow Match and Puzzle identical in layout (only the shuffled pictures
differ, checked side by side).

**Step 3 (2026-12-24): one rule for every activity.** Owner feedback on step 2: keep Colouring, drop the name shown on
opening (`TitleFlash` removed), and in every other activity put **all** the buttons in the left column, stacked from
the top with an even gap (`SideRail`, gap 12), not spread down the screen. So: Color by Number (back, undo, reset),
Shadow Match (back, next, 3/4/5), Memory Pairs (back, restart, 8/12/16), Puzzle (back, mix, 4/6/9), Trace and Dot to
Dot (back, the round green "colour it" button when done, restart), Magic Reveal (back, restart). (Colouring kept its
five buttons spread down the full height until step 4.) No titles on phone anywhere in the activities.

Verified: all eight activities captured on the 17 Pro and SE simulators. iPad: re-captured and compared with the
reference: Colouring, Color by Number, Dot to Dot, Magic Reveal, Trace and the rest pixel-identical; Memory Pairs,
Shadow Match and Puzzle differ only inside the play area (shuffled pictures), their headers identical.

**Next:** `isTabletOnly: false`, a TestFlight build on the owner's phone (tapping, dragging and the style box are not
yet tried by hand), iPhone screenshots.

**Settings (2026-12-24, owner: it needed scrolling on the phone):** compact layout: back in the left side rail, no
title, phone-sized cards and text, so both cards and the footer fit on the SE and 17 Pro without scrolling. The silent
note no longer says "the iPad's" (all eight languages). iPad Settings compared with the reference: identical apart from
that line of text.

**Whole picture on the phone canvas (2026-12-24, owner: "svgs are cutting", "a space below canvas"):** the canvas covers
its card edge to edge (`fitCover`), and on iPad the card is close to the page's shape, but on a phone it was not, so the
top and bottom (17 Pro) or the sides (SE) were cropped. In compact layout Colouring and Color by Number now give the card
the page's exact 4:3 shape (`FitPage`, `fitPageBox`, tested), as big as the space allows, so the whole picture shows. The
screen also reaches into the home bar's strip (`Screen overHomeBar`, a 6 pt margin), so the canvas fills the height; a
swipe up from the very bottom edge still goes home, as in any app. iPad Colouring and Color by Number compared with the
reference: identical.

**Finish buttons and the grown-up gate (2026-12-24, owner):** the big green check and next buttons shown when an activity
is finished (120 or 96 pt on iPad), and the buttons in the start-again and photo sheets, are RAIL_BUTTON (48) on phone,
like every other button. The grown-up gate's keypad (four rows of 72 pt keys) was taller than a phone, so the card ran off
the screen and cropped its close button; on phone the keys are 52 pt and the card about 280 pt tall, with the close button
fully on screen (checked on the 17 Pro and SE; the iPad gate looks as before). Development builds can open the gate with
`littlecolorworld:///?gate=1`, for screenshots.

Not yet looked at on phone: the start-again and photo sheets' pictures (only their buttons are sized).

**Step 4 (2026-12-25): owner feedback from TestFlight build 7.** Colouring's five buttons are now stacked from the top
like every other activity (gap 12). On phone every round button's icon is drawn bolder (stroke 6 on the 48-point grid,
about 3 points, icon 54% of the button). The phone palette's style button stays for every tool and is greyed out
(not pressable) for the pencil and eraser instead of disappearing (the iPad palette still hides its finishes for the
pencil, unchanged). Home: Trace moved to the last tile (both devices): Color, Color by Number, Magic Reveal, Dot to Dot
/ Shadow Match, Puzzle, Memory Pairs, Trace.

Verified: Colouring captured on the 16 Pro Max simulator (stacked buttons, bolder icons); the greyed style button not
yet tried by tap (the simulator can't be tapped from here). iPad: all 14 screens compared with the reference: Colouring,
Color by Number, Dot to Dot, Magic Reveal, Trace and the lists pixel-identical; Home differs by the new tile order (two
rows of four); Puzzle by the jigsaw pieces; Memory Pairs and Shadow Match by shuffle; Settings by the earlier "Silent
mode" wording.

**Released (2026-12-26):** 1.1 (build 8) is live on the App Store for iPhone and iPad.
