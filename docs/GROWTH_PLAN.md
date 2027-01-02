# Growth plan: the #1 coloring app for kids by end of June 2027

Owner goal (2026-12-30): "in 6 months we need to be number one app for best coloring app for kids", on as little budget as
possible. Claude is product manager (this file, docs/ROADMAP.md) and digital marketer (docs/MARKETING.md, with the Claude
Desktop marketing session). Review this plan on the first Monday of every month; log each review at the bottom.

## 1. What "number one" means (so we can tell when we've won)

"Best coloring app for kids" is not one chart. We count four scoreboards, all U.S. App Store unless noted:

**#1 is the ambition, not the forecast** (marketer, 2026-12-30). The checkpoints are gates: each month's real numbers
set the next target, and the June column is revised at the end of March.

| Scoreboard | Baseline (30 Dec 2026) | End of January | End of March | **End of June (ambition)** |
|---|---|---|---|---|
| **Chart:** Top Paid › Kids › Ages 5 & Under (iPad and iPhone) | not ranked (free until 15 Jan) | on the chart at all | top 25 | **#1** |
| **Search, narrow terms first:** `toddler coloring no ads`, `ad free coloring`, `ad free kids games`, `kids drawing` | not in the top 100 for any of ~30 searches | top 100 for two | top 10 for two | **top 3 for all four** |
| **Search, broad terms** (`toddler coloring`, `coloring app for kids`), where Bimi Boo (468K–639K ratings) and Kidlo (237K) sit | not in the top 100 | — | top 100 | top 25 |
| **Ratings:** U.S. average and count | 0 U.S. ratings (2 in Singapore) | **5** | **25** | set from the real rate at the end of March (300 would need about 15,000–30,000 U.S. downloads at 1–2% rating) |
| **Recommendations:** named in "best coloring apps for kids" lists (Common Sense Media, parenting sites, roundups like Adobe Aqua's) | none | pitches sent | 2 | **5, including Common Sense Media** |

Why the paid chart (an **assumption** until we have our own sales against rank from 15 January): the free Kids charts are owned by free-with-purchases apps with hundreds of thousands of ratings
(Bimi Boo 639K, Kidlo 237K). Paid charts need far fewer daily downloads (the only published figure, from 2012, put
the top 25 of a mid-size paid category at about 270 a day), and "paid once, nothing to unlock" is exactly our story.
We will measure the real threshold: in mid-January, note the daily downloads of the apps at #1, #10 and #25 of the
Kids 5 & Under paid chart from a free tracker (Appfigures' public top charts), and set the download target from that.

**Downloads behind the goal (to be corrected in January):** unknown until we see how many U.S. downloaders rate once
the prompt is live. Our best day so far is 20 first-time downloads worldwide (26 Dec, the Reddit day; 54 in all to
29 Dec).

## 2. Where we stand (30 Dec 2026)

- **The product is strong; nobody knows it yet.** 49 first-time downloads in the launch week, 24% daily conversion
  from product page views (very high: the page sells). 10 activities, 600+ pictures, no ads, offline, 8 languages.
- **Search brings downloads, not yet discovery.** First-time downloads by source (launch to 29 Dec): App Store Search
  19 of 54, App Referrer 17 (TikTok, YouTube, Instagram, X), Web Referrer 17 (site, Product Hunt), Browse 1. Page
  views understate Search, but many of those searches are probably for the app's name, so it doesn't show we rank
  for general words. That is still the gap. By country: U.S. 18 downloads from 41 page views, Singapore 10 (102 of 207
  page views, many likely the owner and friends, so overall conversion is understated), Germany 7.
- **Ratings are the bottleneck.** 0 U.S. ratings. Apple publishes only broad search factors (relevance of the name,
  subtitle and keywords; user behaviour such as downloads and ratings). That ratings, conversion, retention and
  download velocity weigh heavily is an **assumption** from ASO vendors (AppTweak, Appradar), not Apple. Either way,
  without ratings we're unlikely to climb search, and without search we stay small.
- **Rivals:** Bimi Boo, Kidlo, Todli, Pinksy. Almost all free with in-app purchases and ads to parents. Our edge is
  the promise they can't make: **no ads, no subscriptions, nothing to unlock, works offline, made by a parent.**

## 3. The strategy in six moves

### Move 1 · Ratings first (January–February)
Nothing else compounds until the U.S. listing has ratings.
- **Ship 1.2, target mid January:** the "For grown-ups" card and Apple's rating prompt (built 2026-12-30, on main).
  It depends on the owner's device test, native-speaker checks of the new wording and App Review, so mid January is a
  target, not a promise.
- Every future update keeps the rating prompt's turn (once per version, iOS caps it at three a year), so **frequent
  updates = more chances to be rated**. Another reason for a steady release rhythm (Move 3).
- **No custom review prompt or pop-up of our own** (Apple 5.6.1): the only prompt is Apple's. Settings, behind the
  gate, has a passive "A note from the maker" with a "Write a review" button; the Home card never mentions reviews.
  Never paid, swapped or tied to a code or giveaway. Outside the app, honest asks are fine: "if it's earned a place on your iPad, a rating helps other parents find it" in What's New, posts, emails.
- Reply to every App Store review (App Store Connect › Ratings and Reviews). Replies show on the page and win trust.

### Move 2 · Search (continuous, from 1.1.1)
- Keywords now `…drawing` (1.1.1). Track positions for the four goal searches plus ~10 others **every Monday**
  (the free iTunes Search API, as the 30 Dec check did) in the log below.
- **One keyword change per release, never more**, so each change can be judged. Next candidates: `print`, `glitter`,
  `offline`, `2,3,year,old`.
- **Subtitle test in 1.2:** `Coloring Games for Toddlers` → `Ad-Free Coloring for Kids` (puts "ad free" and "kids"
  in the strongest field after the name; "toddlers" moves to keywords). Decide with the owner; a subtitle change is
  only possible with a version.
- **Product Page Optimization** (free A/B tests): from February, test the first screenshot (Home with ten tiles vs a
  finished picture with confetti vs "No ads, ever"). Keep the winner.
- **Custom product pages** (free, up to 35): one per audience and link source: "toddler" (Instagram/TikTok bio),
  "drawing" (the Free Drawing clips), "teachers" (classroom posts), "travel" (offline). Apple reports a higher
  conversion when visitors land on a matching page, and they also appear in search.

### Move 3 · A release train every two weeks (owner 2027-01-02; was every 3–4 weeks)
**Every other Monday, whatever is finished and tested on TestFlight ships**; anything not ready waits for the next train,
so no release slips. Small trains need only What's New; the **big-story** releases (marked ★) also get new
screenshots, preview videos and a launch push, about every 4–6 weeks. New pictures need no train: they go out over the
CDN whenever they are ready. Apple reviews one version at a time, so a train leaves only once the one before is live.

| Train (2027) | Release | Headline (the clip) | Also in it |
|---|---|---|---|
| **2 Jan** | **1.1.1** | Free Drawing + Word Search (10 activities) | Trace colors itself (in review) |
| **once 1.1.1 is live (aim Mon 11 Jan)** | ★ **1.2** | **Pinch to zoom** (parents asked, 2027-01-01): "tiny parts, little fingers"; **picture moves** (owner 2027-01-02: each finished picture swims, flies, drives or dances, with a "move again" button) | "For grown-ups" + rating prompt, tiny spaces, smooth drawing lines; Print a drawing if ready (branch `feature/print-drawings`), subtitle test |
| **Mon 25 Jan** | **1.3** | **Stickers** (parents asked, 2027-01-01): every finished picture becomes a sticker in a "My Stickers" album | **Dot to Dot levels** (owner 2027-01-03, after Little Lines: Easy 6–14 dots round the edge as today, Medium ~20–30 with a big inner part or two, Big ~40–60 drawing the whole picture part by part; sample picture first); **Easiest first** (each theme's pictures ordered by their number of parts); **store localisation** if Apple has fixed the name error (Move 6) |
| **6 Feb** | pack | **Lunar New Year** pictures + Lantern Sky look (CDN), **In-App Event** | Valentine's pack 7 Feb |
| **Mon 8 Feb** | ★ **1.4** | **Time-lapse**: a finished picture replays from blank (from the saved commands; a grown-up can save or share it) | **Time to stop** with a **daily time limit** (behind the gate; the crayons get sleepy, the picture is kept, the app says goodbye), the **"Ask me" line** |
| **Mon 22 Feb** | **1.5** | **New app languages**, first wave (Move 6) | **Left-handed layout** (paints and tools on the left, a switch in grown-up settings) |
| **March** | pack + 2 trains | Spring + **Easter** pictures, In-App Event | Word Search 5×5; harder levels for Puzzle and Memory |
| **April** | ★ train | **My Pages: a photo becomes a coloring page** (branch `feature/my-pages`): "my dog as a coloring page" | First check Kids Category rules for photos, the permission wording and "Data Not Collected" |
| **May** | pack + trains | **Mother's Day card**: color it, print it or save it | "What they made" gallery for parents, spoken letter names in Trace |
| **June** | pack + trains | **Summer travel**: "works on a plane" pack, In-App Event | Plan the back-to-school release |

Version numbers follow the trains (1.3, 1.4, …); a fix between trains is a 1.x.1.

Product rules for every release: one clear story; kids-first (no reading, no failing); the 10-second clip is drafted
**before** the feature is built (if it can't be shown in 10 seconds, rethink it); TestFlight with the owner's kids;
what's built is measured (did downloads or ratings move?).

### Move 4 · Be seen for free: the content engine
Run by the marketer (docs/MARKETING.md), with these priorities. What has worked so far (one to three days each, small
numbers): **Reddit** gave the clearest download signal (26 Dec: 52 product page views, 20 first-time downloads, though
not all proven to be Reddit); **YouTube Shorts** the most reach ("Rub to reveal" 585 views, 41% stayed; "Tap to color"
532, 13%); TikTok 37–83 views a video; X near zero. Views have not yet been shown to become downloads: read App Store
Connect › Campaigns (the `ct` links) before crediting a channel.
1. **Three good short videos a week** on TikTok, Reels and Shorts, not daily for its own sake. Repeat the formats that
   hold viewers: a satisfying action and a finished picture in the first second, the reveal format ("Rub to reveal"
   held 41% of viewers, three times "Tap to color"'s 13%; the "What's hiding?" mystery that builds on it first goes out
   on 31 December, no data yet), real kid-made drawings. Each release adds clips. X is low priority.
1b. **Reddit and parent communities** (the owner posts, within each community's rules; Claude drafts): the best
   download signal so far.
2. **Earned recommendations, by email (free; owner to approve the list and the pitch):** Common Sense Media, kids' app reviewers (Smart Apps for Kids,
   Teachers With Apps, Children's Technology Review), "best ad-free apps for toddlers" lists, parenting newsletters.
   After 15 January, give reviewers **offer codes** (free downloads, no cost to us); check Apple's offer-code rules for
   a paid app, and whether code users can rate, before relying on them. Target: 5 lists by June.
3. **Small creators** (owner to approve; 2,000–20,000 followers, toddler activities, Montessori, homeschool, travel with kids):
   offer codes and an honest look, nothing paid. 10 a month from February. Pok Pok's lesson: one framing word
   ("Montessori") changed their marketing; test ours ("screen time you don't feel bad about", "calm", "no ads").
4. **Apple featuring nominations** (App Store Connect › Featuring), each **6–8 weeks ahead**: Lunar New Year (submitted
   2026-12-30), Mother's Day (by mid March), Summer travel (by mid April). **Never nominate a feature
   that isn't built and dated.** My Pages (1.3) only once it is built and its date is set, and only after checking
   Apple's Kids Category rules for a child's or family's photos, the photo permission wording, and that "Data Not
   Collected" stays true (photos never leave the device). The story Apple
   editors look for is ours: a parent who built the app his kids needed, no ads.
5. **Website as a search engine magnet:** one page per theme and per need ("ad-free coloring app for toddlers",
   "coloring app that works offline on a plane", "coloring for 2 year olds"), App Store screenshots only (the clipart
   licences forbid putting pictures on the web). Google traffic becomes Web Referrer views.
6. **Communities, value first:** Reddit (r/toddlers when people ask for ad-free apps, r/AppHookup on price drops),
   Facebook parent groups, Product Hunt (6 Jan).

### Move 5 · Price as a growth tool, not just revenue
- From 15 Jan: $0.99 one-time (owner decision; keep it: "free until 15 Jan" is public, and the change tests the paid
  chart with real data). Expect downloads, and so ratings, to slow; review after 30 days.
- **Planned free days** (owner to approve), at most 2–3 a quarter and only announced ones, never switching back and forth, each around a release or pack (for example the My Pages launch weekend):
  price set to free for 48 hours, posted to "apps gone free" sites and r/AppHookup. Each spike brings downloads,
  then ratings from the prompt, which lift search for the weeks after. Apple lets prices change on a schedule.
- No in-app purchases, no subscriptions, ever: it's the brand.

### Move 6 · Speak parents' languages, in the store and in the app (owner 2027-01-02: "we really have to localise")
**Store first, it is the bigger win.** A parent searching in German or Japanese only finds us through a listing in
that language, and Apple also reads a second listing in some stores (in the U.S., Spanish (Mexico) keywords count
as well as English), so each localisation adds search words. The texts and screenshots for 9 listings are ready
(docs/ASO_LOCALIZED.md, `store/ios/*-<code>/`); only App Store Connect's "name already being used" error blocks them.
1. **Unblock (owner):** contact Apple Developer Support (App Store Connect › App Information) with the error; Claude
   drafts the message. **Sent by the owner 2027-01-03** (developer.apple.com/contact › App Setup › Metadata, Screenshots
   and App Previews › Email; it also asks whether the 1.2 name "Little Color World: Coloring" would be blocked). Reply
   comes by email with a case ID. One try after 1.1.1 is live, with the planned names, not new guesses.
2. **Ship the 9 listings** with the first train after Apple fixes it: English (U.K., Australia), Spanish (Mexico),
   German, French, Portuguese (Brazil), Japanese, Korean, Chinese (Traditional). Never Chinese (Simplified).
3. **New app languages, first wave (1.5):** Italian, Dutch, Polish, Swedish, Turkish and Indonesian: big iPad
   markets with Latin letters, so no layout work. Each is about 180 short strings plus theme names, a launch-screen
   file and a store listing with screenshots (all scripted); Word Search gets word lists only where they read well.
   Later waves: Danish, Norwegian, Finnish, Vietnamese, Thai; Arabic and Hebrew need right-to-left layout first.
4. **Native check after shipping** (owner rule 2026-12-14): a parent who speaks it reads the app and the listing;
   fixes go in the next train.

## 4. Budget

| Item | Cost |
|---|---|
| Everything in Moves 1–5 | $0 (owner's and Claude's time) |
| Apple Developer Program, domain | already paid ($99 a year, about $14 a year) |
| Apple Ads promo credit | **owner to approve.** Free credit (amount and expiry unknown: ask Apple; plan for $100). Start only with 5+ U.S. ratings **and** the grown-ups card live, ideally in a short free window with a pack; a near expiry overrides the wait. Expect 20–30 downloads: a keyword test, not growth (docs/MARKETING.md "Apple Ads test") |
| Firebase Hosting | free plan; move to Blaze with a budget alert only if packs pass about 360 MB a day |
| **Optional, ask the owner first** | Awards with entry fees (e.g. Mom's Choice Awards) and paid creator posts: not planned |

## 5. How we run it

- **Monday (Claude, 20 min):** search positions, chart position (from 15 Jan), ratings, last week's downloads,
  sources and conversion from App Store Connect, best and worst post. One line each in the log below.
- **Every release:** a one-paragraph brief before building (story, clip, metric to move); after release, what moved.
- **First Monday of the month:** review this plan against the scoreboard; change one thing that isn't working.
- **Roles:** owner decides, tests with the kids, records nothing on camera (faceless), and **sends** outreach emails
  and posts to Reddit and other communities (Claude drafts them); Claude (PM) plans, builds and ships; Claude Desktop
  (marketer) runs the calendar and posts only on TikTok, YouTube, Instagram and X, with the owner's approval.

## 6. Risks and what we'd do

| Risk | Sign | Response |
|---|---|---|
| Ratings stay low after 1.2 | under 12 U.S. ratings by end of February (between the 5-in-January and 25-in-March gates) | free weekend + rating prompt; ask friendly parents (honestly) to rate; check the card shows often enough |
| $0.99 kills downloads | daily downloads fall by more than half after 15 Jan | more free days; consider "free with one theme, one purchase unlocks all" only as a last resort (it breaks "nothing to unlock") |
| A rival copies "no ads" | new ad-free competitors in search | lean on the maker's story, the 10 activities and the free monthly packs |
| App Review rejects a release | rejection | releases are small; reply the same day; content packs keep the news flowing meanwhile |
| Owner time runs out | posts missed | Claude batches a week's posts in one sitting; Claude now schedules Instagram too |

## 7. Decisions for the owner

0. Everything marked "owner to approve": price after 15 Jan, free days, Apple Ads spend, creator gifting, outreach.
1. Approve the scoreboards and the January and March gates above (June stays the ambition).
2. 1.2's subtitle test: `Ad-Free Coloring for Kids`?
3. Free days: up to 3 a quarter, around launches?
4. ~~Order of the big features~~ decided 2027-01-01: zoom in 1.2, stickers in 1.3, My Pages in 1.4.

## Log
- 2027-01-03: from Little Lines (its Dot to Dot has 72 pictures with up to 600 dots, tracing inner parts too; its
  settings offer several songs): owner put **Dot to Dot levels in 1.3** (build starts 2027-01-04, one sample picture at
  all three levels first; dots traced from the artwork, numbers counting on from part to part, a green start dot for
  each part, a 3-button level picker opening on Easy; older apps keep reading today's dots). **Music choices: to
  explore** (not yet in a train): a few more of our own tunes (tools/sound, no licences; three calmer ones were made
  and set aside on 2026-12-05) and where to choose them.
- 2027-01-02: owner: **two-week release train** (Move 3 rewritten: every other Monday, ★ big-story releases every
  4–6 weeks get the full store refresh) and **localise the store and add languages** (Move 6 added).
- 2027-01-02: learnt from Little Lines (closest competitor: colouring first with dot to dot, colour by number and
  tracing; launched 4 Nov 2026, 0 ratings, free with 5 pictures then one purchase, 500 pictures, 15 languages; read from
  its public App Store text only). Owner added four ideas to the plan:
  - **Time-lapse (1.3):** replay a finished picture from blank, from the undo history's commands (no bitmaps); a grown-up
    can save or share it. The release's clip.
  - **Easiest first (1.3):** order each theme's pictures by their number of colourable parts, simplest first.
  - **Left-handed layout (1.4):** paints and tools on the left, a switch in grown-up settings.
  - **Daily time limit (1.3):** folded into Time to stop, behind the grown-up gate.
  - Later, not planned yet: a spoken voice for instructions; a profile for each child.
- 2027-01-02: picture moves ship in **1.2** (owner), not 1.3: they are done and on main; one line added to 1.2's What's New.
- 2027-01-02: learnt from a new drawing app's listing (Kritzel, ages 3–8, free with a one-time unlock, 0 ratings; read
  from its public App Store text only). Owner: "take all the best things that are applicable". Taken:
  - **Time to stop (1.3):** its headline is ending screen time without a fight; no colouring app says this. Ours: the grown-up
    picks a time behind the gate; the session ends calmly by itself (never a countdown the child sees, no scores).
  - **"Ask me" line (1.3):** a question for the grown-up when a picture is finished, to talk about it at the table.
  - **Description shape:** hook, how it works, promise list, the maker's story; drafted for 1.2 in docs/ASO.md.
  - **Release notes** in the child's world, concrete and warm; drafted for 1.2 in docs/ASO.md.
  - Not taken: in-app purchases (we sell once, everything included), a review link (App Review 5.6.1; we use Apple's
    prompt only). Their edge we can't match yet: a listing in 6 languages (ours blocked, see docs/ASO.md).
- 2026-12-30: plan written (Claude as PM). Baseline in section 1. Marketer (Claude Desktop) reviewed it the same day:
  staged gates instead of fixed June numbers, narrow search terms first, Reddit as the best signal so far, three good
  clips a week instead of daily, keep the 15 January price, Apple Ads only with ratings. All folded in.
- 2026-12-30: six corrections from the marketer applied (the reveal-format figure, the February warning sign, ranking
  factors labelled an assumption, the review rule as built, who sends outreach and Reddit posts, no nomination for
  My Pages before it's built and checked); 1.2's mid-January date is a target. docs/MARKETING.md now matches Move 4.
- 2026-12-30: Lunar New Year featuring nomination submitted by the owner (New Content, 3 February, all countries).
- 2026-12-30: figures corrected from App Store Connect (data to 29 Dec, read by the marketer): 26 Dec was 52 page
  views and 20 downloads (114/30 were running totals); downloads by source and country added to section 2.
- 2027-01-01: two parent requests, owner decided: **zoom in 1.2, stickers in 1.3**; My Pages moves to 1.4 and
  "What they made" joins 1.5. Briefs below.
  - **Zoom (1.2):** two fingers pinch and move, one finger paints or slides; 1× to 8×, never smaller than the whole
    picture; a big "whole picture" button when zoomed; every picture opens at 1×; in Color, Color by Number, a
    drawing's colour step and Magic Reveal's colour step. Story "Tiny parts, little fingers: pinch to zoom". Clip:
    zoom into an eye, tap, zoom out. Metric: fewer "hard to colour" comments.
  - **Stickers (1.3):** finishing any picture in any activity gives a sticker of that picture, flying into a "My
    Stickers" album (Home tile). Never withheld, never random, never tied to days; the album shows only stickers
    earned, no empty slots or counts; offline, no data. Story "Every finished picture becomes a sticker". Clip:
    confetti, sticker flies to the album. Metric: reviews and parents' comments (no analytics); ratings after the
    prompt moves to this moment.
- Note: any fix for 1.1.1 must be built from `9d0dccd` (build 19), not main (main has the unreleased grown-ups card).
