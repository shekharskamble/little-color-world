# Competitors we watch

Owner 2027-01-02: "as a product manager you need to remind me periodically what are they adding and how can we keep
on improving". Read from public App Store listings only (never by name in our own listing or screenshots, guideline
2.3.7). Decisions taken from them are in docs/ROADMAP.md (D21, D22) and docs/GROWTH_PLAN.md.

## How we check
- **When:** with every release train (every other Monday), and whenever the owner names a new app. Claude raises it
  unprompted.
- **How:** `python3 tools/store/competitors.py` shows what changed since the last saved check (new version and its
  What's New, ratings, price, languages, lines added to or removed from the description); `--save` stores the check in
  `tools/store/competitors-snapshot.json`. A new app to watch goes into `WATCH` in the script and a section below.
- **Then:** a log line below (date, what changed, what it means for us), and any idea worth taking goes to the owner
  as a proposal, never straight into the plan.

## Where we stand against them (2 Jan 2027)
| | Little Color World | Little Lines | Kritzel |
|---|---|---|---|
| Ages | 2–5 | toddlers to grown-ups | 3–8 |
| Price | free until 15 Jan, then $0.99, everything included | free with 5 pictures, then one purchase | free, one purchase unlocks more |
| Pictures | 600+ in 18 themes, more over the CDN | 500, easiest to hardest | none (free drawing) |
| Activities | 10 | colouring, dot to dot, colour by number, finish the picture, tracing (letters, cursive), guessing games, notebooks | drawing that comes alive |
| Store languages | English (U.S.) only (blocked, docs/GROWTH_PLAN.md Move 6) | 15 | 6 |
| Ratings (U.S.) | ours are real | 0 | 0 |
| Only they have | | a spoken voice, Apple Pencil pressure, profiles per child, left-handed layout, time-lapse, badges, daily limit | ending screen time calmly, a question for the parent |
| Only we have | zoom to 8×, picture moves, nothing to unlock, Magic Reveal, Shadow Match, Puzzle, Memory, Word Search with pictures | | |

## Little Lines: Kids Coloring (id 6819855872)
Closest competitor. Seller Lukas Volprecht; launched 2026-11-04; 1.3.1 on 2026-12-01; 4+, Education; 187 MB;
iOS 17+; 15 languages; optimised for a folding iPhone.
- **Website (littlelinesapp.com, read 2027-01-03):** English and Czech; also on **Android**; US$4.99 (local prices per
  country). One long page: hero with store buttons, a seasonal section (free Advent calendar, letter to Santa), ten
  numbered features, one hook explained with before/after pictures (colour never spills), an Apple Pencil demo you
  scroll, age modes, pictures by category, the parent lock as a feature, a promise list, free vs full, an FAQ. A
  public **changelog** and an **ideas form**; a support page where "a real person answers". No reviews, press,
  founder story, video, printables, email signup or social links.
- **Has:** scribble that stays in the part where it started; tap or scribble to fill; ten brushes (pencil to oil,
  glitter, rainbow); Apple Pencil pressure; 500 pictures from easy to hard (mandalas and stained glass for grown-ups);
  six ways to colour; dot to dot (72, up to 600 dots); colour by number; "finish the picture" (27, read aloud); letter
  and number tracing, print and cursive; spoken guessing games; notebooks; a recorded voice in all 15 languages,
  offline; your own pictures from Photos or Files; on-device "smart colours"; 40 stickers and badges; a time-lapse
  video; a profile per child; a left-handed layout; settings behind a lock with a daily time limit; sharing and
  printing for grown-ups only; no ads, no tracking, no accounts.
- **Taken (D22, owner 2027-01-02):** time-lapse, easiest first, left-handed layout, daily time limit.
- **Taken (owner 2027-01-03):** Dot to Dot with more dots over the whole picture, as levels for our ages (1.3). **To explore:** a choice of background tunes (theirs rotate, or one is picked in settings).
- **Later maybe:** a spoken voice, profiles per child.
- **Not chasing:** Pencil pressure, cursive, notebooks, mandalas, smart colours (older kids and grown-ups).

## Kritzel: Doodle for Kids (id 6841390941)
Seller Karolin Marion Anna Schafer (Switzerland); launched 2026-12-15; 1.2 on 2027-01-02; ages 3–8; 4.9 MB; 6
languages.
- **Has:** the parent sets a time (90 s to 30 min) and the session ends by itself with a goodbye; every doodle gets eyes
  and legs and walks off; 40+ wishes to draw; a question for the family at the end; one-time purchase for more moments,
  vehicles and saved worlds; no ads, no data, no streaks, purchases behind a parent gate.
- **Taken (D21, owner 2027-01-02):** Time to stop, the "Ask me" line, the listing's shape (hook, how it works, promise
  list, maker's story) and warm release notes; picture moves (our own take, not doodles with legs).

## Little Colour Worlds (id 6830894684)
Every Bit Ltd; released 2026-11-07; 1.0.7 on 2026-12-31. A cosy colouring book for grown-ups (English village
scenes, one-time unlock). Not a competitor for parents; watched only because its name is close to ours (it may be
part of why App Store Connect refuses our localised names, docs/GROWTH_PLAN.md Move 6).

## Log
- 2027-01-03: owner: Little Lines' Dot to Dot (more dots, inner parts too) → **Dot to Dot levels in 1.3**; its music choice → explore a few more tunes of our own.
- 2027-01-03: Little Lines' website read (above). Ideas for ours proposed to the owner: a public "What's new" page with
  an ideas link, a tap-to-colour demo on the home page, one hook with before/after pictures, the grown-up gate shown as a
  feature, a seasonal section, free printables (only after checking the artwork licences).
- 2027-01-02: first saved check (`competitors.py --save`): Little Lines 1.3.1 (0 ratings), Kritzel 1.2 (0 ratings),
  Little Colour Worlds 1.0.7 (0 ratings). Next check: with the next train, or Mon 11 Jan.
