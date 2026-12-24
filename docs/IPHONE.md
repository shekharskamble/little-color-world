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
   landscape and no iPad): smaller buttons (still at least 60 pt for small fingers), smaller titles, tighter padding.
   A single hook decides it, so the iPad keeps its current sizes untouched.
2. Fix the screens in the order above (Home, pickers, colouring first: what a child sees first).
3. Check every screen on the 17 Pro and SE simulators after each step, and the iPad 13" for no change.
4. Then: `app.json` `isTabletOnly: false` (so a prebuild keeps iPhone), iPhone 6.9" screenshots, TestFlight on the
   owner's phone, release as 1.1 with the new keywords (docs/ASO.md).
