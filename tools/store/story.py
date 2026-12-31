"""The App Store preview videos' storyboards (docs/ASO.md "App preview videos"): the caption over each shot, and the
pictures `preview story` puts together: the sunny background with the app's frame, the captions and the end card.

Usage: python3 story.py <video> <cuts> <out dir>
  video  1, 2, 3 or update (STORIES below, iPad 1600 x 1200), or phone or phone-update (the iPhone 6.9" videos,
         1920 x 886: run `preview` with PREVIEW_SIZE=1920,886)
  cuts   where each shot is in the take, seconds: "from-to,from-to,..." (one per shot, in order); "from-to@<file>"
         takes that shot from another recording (the iPhone video was played in two takes)
Writes the pictures and <out dir>/plan.json; then `preview story <take.mp4> <out.mp4> <out dir>/plan.json <music.wav>`.
"""
import json
import sys
from pathlib import Path

from PIL import Image, ImageDraw, ImageFilter, ImageFont

INK = '#2A2733'
SOFT = '#6E6152'
FONT = '/System/Library/Fonts/SFNSRounded.ttf'
RED, ORANGE, GREEN, BLUE, PURPLE, PINK = '#E8453C', '#FF8A1F', '#3DBE6B', '#3A7BEB', '#8A5CE6', '#FF3D8B'
ICON = Path(__file__).resolve().parents[2] / 'assets/icon.png'

# Sizes per device: the video, the app's frame, and the text (caption with and without a line under it, end card).
LAYOUTS = {
    'ipad': {'W': 1600, 'H': 1200, 'frame': (176, 222, 1248, 936), 'radius': 40,
             'head': (78, 28), 'sub': (40, 128), 'solo': (88, 52),
             'icon': (340, 170), 'title': (104, 560), 'tagline': (46, 710), 'badge': (42, 860, 86),
             'line': '600+ pictures and 10 activities for ages 2 to 5'},
    # iPhone 6.9" landscape app preview. The frame has the phone screen's shape (2868 x 1320).
    'phone': {'W': 1920, 'H': 886, 'frame': (210, 162, 1499, 690), 'radius': 54,
              'head': (66, 14), 'sub': (34, 98), 'solo': (74, 40),
              'icon': (250, 120), 'title': (92, 400), 'tagline': (40, 530), 'badge': (38, 640, 76),
              'line': '600+ pictures and 10 activities for ages 2 to 5'},
    # Vertical social clips (TikTok, Reels, Shorts), 1080 x 1920: a 4:3 crop of the picture under a big caption, the
    # app's name below it, and nothing important in the bottom fifth or the right edge (the apps' buttons sit there).
    'vertical': {'W': 1080, 'H': 1920, 'frame': (40, 470, 1000, 750), 'radius': 48,
                 'head': (96, 170), 'sub': (48, 300), 'solo': (104, 220),
                 'icon': (300, 380), 'title': (104, 760), 'tagline': (46, 900), 'badge': (44, 1010, 92),
                 'line': '600+ pictures · 10 activities · ages 2 to 5', 'badges_down': True, 'brand_y': 1300},
}
# The mystery clips, and clip-draw since its rework on 2026-12-30 (owner 2026-12-29, after "Rub to reveal" held three times more viewers than "Tap to color"): the
# question big and a little lower (YouTube's buttons cover the top), "No ads" large and above where the apps lay the
# video's title over the bottom fifth, and a shorter end card so the clip loops soon after the reveal.
LAYOUTS['mystery'] = {**LAYOUTS['vertical'], 'frame': (40, 490, 1000, 750), 'head': (124, 180), 'sub': (54, 340),
                      'brand_y': 1295, 'brand_big': True, 'end_seconds': 1.8,
                      'line': '600+ pictures · made for ages 2 to 5'}
# TikTok's own full-screen style (owner 2026-12-31, a test: the yellow-card clips lost most viewers after a second): the
# app's white page fills the whole screen, so there is no card and no brand line; the name comes on the end card only.
# Tall phones trim about 90 px off each side of a 9:16 video there, so text and picture keep clear of the edges.
LAYOUTS['full'] = {**LAYOUTS['vertical'], 'frame': (0, 420, 1080, 1142), 'radius': 0, 'plain': '#FFFFFF',
                   'head': (118, 260), 'end_seconds': 1.6, 'fade': 0.15, 'line': '600+ pictures · made for ages 2 to 5'}
del LAYOUTS['full']['brand_y']
FULL = ('clip-dino',)
L = LAYOUTS['ipad']
FADE = 0.45

SAME = None

UPDATE = [
    ([('10 activities', PURPLE), (' in one app', INK)], '600+ pictures, made for ages 2 to 5', (1.0, 1.05)),
    ([('Tap to ', INK), ('color!', GREEN)], 'No mess and no wrong answers', None),
    ([('Draw it, ', INK), ('then color it', GREEN)], 'New: lines and shapes become a page to color', None),
    SAME,
    ([('Word search', PINK), (' with pictures', INK)], 'New: each word found colors its picture', None),
    ([('Trace', BLUE), (', and it colors itself', INK)], 'Follow the dots around the outline', None),
    ([('Color ', INK), ('by number', BLUE)], None, None),
    ([('Magic ', PURPLE), ('reveal', INK)], None, None),
    ([('Dot', ORANGE), (' to ', INK), ('dot', ORANGE)], None, None),
    ([('Picture ', INK), ('puzzles', RED)], None, None),
    ([('Memory', PINK), (' pairs', INK)], None, None),
    ([('Shadow', BLUE), (' match', INK)], None, None),
]

# Each video's shots: (caption segments, subline or None, zoom (start, end) or None). A segment is (text, colour).
# SAME keeps the caption of the shot before (one action cut into two stretches).
STORIES = {
    '1': [
        ([('Made for ', INK), ('little hands', PINK)], None, (1.0, 1.08)),
        ([('Hundreds of ', INK), ('pictures', ORANGE), (' to color', INK)], 'Unicorns, dinosaurs, space, sea animals and more', None),
        ([('One tap ', GREEN), ('fills it in', INK)], 'No mess and no frustration', None),
        SAME,
        ([('Every picture is a ', INK), ('win!', PURPLE)], None, None),
        ([('Saved', BLUE), (' to come back to', INK)], 'Pick up any picture where you left off', None),
    ],
    '2': [
        ([('8 activities', PURPLE), (' in one app', INK)], None, (1.0, 1.06)),
        ([('Color ', INK), ('by number', BLUE)], 'Matching paints glow, so no reading is needed', None),
        SAME,
        ([('Magic ', PURPLE), ('reveal', INK)], 'Rub to uncover a hidden picture', None),
        ([('Dot', ORANGE), (' to ', INK), ('dot', ORANGE)], 'Join 1, 2, 3 to make a picture', None),
        ([('Trace', BLUE), (', then color', INK)], 'Follow the dotted line around each picture', None),
        SAME,
    ],
    '3': [
        ([('Picture ', INK), ('puzzles', RED)], 'Big pieces that snap into place', None),
        SAME,
        ([('Memory', PINK), (' pairs', INK)], 'Turn two cards, find a match', None),
        SAME,
        ([('Shadow', BLUE), (' match', INK)], 'Which picture fits the shadow?', None),
        SAME,
        ([('Pay once. ', INK), ('Everything', GREEN), (' included', INK)], 'Every picture and every game, no subscriptions', None),
    ],
    # iPhone (owner 2026-12-25: one video, the features and how many pictures there are). Shots: Home; the themes
    # scrolled; a picture coloured tap by tap; its confetti; Color by Number; Magic Reveal; Dot to Dot.
    'phone': [
        ([('8 activities', PURPLE), (' in one app', INK)], 'Made for ages 2 to 5', (1.0, 1.05)),
        ([('600+ pictures', ORANGE), (' to color', INK)], '18 themes, all included, and new pictures added free', None),
        ([('Tap to ', INK), ('color!', GREEN)], 'No mess and no frustration', None),
        ([('Every picture is a ', INK), ('win!', PURPLE)], None, None),
        ([('Color ', INK), ('by number', BLUE)], 'Matching paints glow, so no reading is needed', None),
        ([('Magic ', PURPLE), ('reveal', INK)], 'Rub to uncover a hidden picture', None),
        ([('Dot', ORANGE), (' to ', INK), ('dot', ORANGE)], 'Plus puzzles, tracing, memory and matching games', None),
    ],
    # 1.1.1 (owner 2026-12-29): one preview per device that quickly shows every activity: Home; a picture coloured;
    # the two new activities and the Trace reveal; then a quick look at the other six. `update` is the iPad 13" one,
    # `phone-update` the iPhone 6.9" one (same shots).
    'update': UPDATE,
    'phone-update': UPDATE,
    # Vertical clips for TikTok and Reels (owner 2026-12-26), 10-15 s each, cut from the iPhone takes.
    'clip-color': [
        ([('Tap to ', INK), ('color!', GREEN)], 'No mess, no frustration', None),
        ([('Every picture is a ', INK), ('win!', PURPLE)], None, None),
    ],
    'clip-pictures': [
        ([('600+', ORANGE), (' pictures', INK)], '18 themes, new ones added free', None),
        ([('One tap ', GREEN), ('fills it in', INK)], 'Made for ages 2 to 5', None),
    ],
    'clip-magic': [
        ([('Rub to ', INK), ('reveal', PURPLE)], 'A hidden picture appears', None),
        ([('Join the ', INK), ('dots', ORANGE)], '1, 2, 3… and it comes to life', None),
    ],
    'clip-number': [
        ([('Color ', INK), ('by number', BLUE)], 'Matching paints glow, no reading needed', None),
    ],
    # The update's new activities (owner 2026-12-29: clips for after the release), cut from the iPad 13" take. clip-draw
    # opens on the finished picture (owner 2026-12-30: the blank page first gave nobody a reason to stay).
    'clip-draw': [
        ([('Draw ', INK), ('your own!', PINK)], 'My kids asked, “Can we draw our own?”', None),
        ([('A blank ', INK), ('page…', ORANGE)], 'Draw anything with one finger', None),
        ([('Then ', INK), ('color it!', GREEN)], 'Your drawing becomes a coloring page', None),
    ],
    'clip-words': [
        # Reworked 2026-12-31 (owner: "remake both"): the first word is already being found in the first second.
        ([('Find the ', INK), ('CAKE!', PINK)], 'Each word you find colors its picture', None),
        SAME,
        ([('Now the ', INK), ('GLUE', BLUE)], 'Each word you find colors its picture', None),
        ([('And the ', INK), ('KOI…', ORANGE)], 'Each word you find colors its picture', None),
        ([('All ', INK), ('colored in!', GREEN)], '3 words, 3 pictures', None),
    ],
    'clip-trace': [
        # Reworked 2026-12-31: close on the tail, then a fin; the whole fish only at the end.
        ([('What ', INK), ('is it?', BLUE)], 'Guess before it colors itself!', None),
        SAME,
        ([('A ', INK), ('koi fish!', ORANGE)], 'Trace it, and it colors itself', None),
    ],
    # One hidden picture for the whole clip, its face last (the raccoon with the cupcake, Magic Reveal, animal-10).
    'clip-hiding': [
        ([('What’s ', INK), ('hiding?', PURPLE)], 'Guess before you see the face!', None),
        ([('A ', INK), ('raccoon!', PINK)], 'Did you guess it?', None),
    ],
    # TikTok only, full screen: Baby Dino (Magic Reveal, dino-01), tail first and face last. The last shot's third value
    # is the page's own colour once it is finished, carried on above and below the picture.
    'clip-dino': [
        ([('Who’s ', INK), ('hiding?', PURPLE)], None, None),
        ([('A baby ', INK), ('dino!', GREEN)], None, None, '#CFE8FF'),
    ],
    # The maker's story without a face or voice (owner 2026-12-27: "I don't want to expose myself"), in place of the
    # week-1 talking-head video: text over the app, the same takes as the clips above.
    'clip-story': [
        ([('I have ', INK), ('two kids', PINK)], 'Every coloring app had ads or paywalls', None),
        ([('So I built ', INK), ('one', GREEN)], 'No ads, no subscriptions, no paywalls', None),
        ([('Every picture is a ', INK), ('win!', PURPLE)], 'No wrong answers, just confetti', None),
        ([('10 calm ', INK), ('activities', BLUE)], 'Drawing, word search, color by number and more', None),
        ([('Rub to ', INK), ('reveal', PURPLE)], 'Works offline, made for ages 2 to 5', None),
    ],
}
BADGES = ['No ads', 'No in-app purchases', 'Works offline']
# How long the end card shows: store previews 3.2 s, social clips 2.5 s (they loop, so shorter keeps it moving).
END_SECONDS = {False: 3.2, True: 2.5}


def font(size: int, weight: str) -> ImageFont.FreeTypeFont:
    f = ImageFont.truetype(FONT, size)
    f.set_variation_by_name(weight)
    return f


def sky() -> Image.Image:
    """Warm sunny gradient, like the app's Sunny Meadow sky (as in the screenshots)."""
    top, bottom = (255, 226, 140), (255, 246, 220)
    W, H = L['W'], L['H']
    bg = Image.new('RGB', (W, H))
    d = ImageDraw.Draw(bg)
    for y in range(H):
        t = y / (H - 1)
        d.line([(0, y), (W, y)], fill=tuple(round(a + (b - a) * t) for a, b in zip(top, bottom)))
    return bg


def frame_box() -> list[int]:
    x, y, w, h = L['frame']
    return [x, y, x + w - 1, y + h - 1]


def background() -> Image.Image:
    """The sky with a soft shadow and a white rim where the app's screen goes."""
    if 'plain' in L:
        return Image.new('RGB', (L['W'], L['H']), L['plain'])
    r = L['radius']
    bg = sky().convert('RGBA')
    shadow = Image.new('RGBA', bg.size, (0, 0, 0, 0))
    x0, y0, x1, y1 = frame_box()
    ImageDraw.Draw(shadow).rounded_rectangle([x0, y0 + 14, x1, y1 + 14], r + 6, fill=(120, 80, 0, 70))
    bg = Image.alpha_composite(bg, shadow.filter(ImageFilter.GaussianBlur(22)))
    ImageDraw.Draw(bg).rounded_rectangle([x0 - 8, y0 - 8, x1 + 8, y1 + 8], r + 8, fill='#FFFFFF')
    if 'brand_y' in L:
        # The app's icon and rainbow name under the picture, on every frame of a vertical clip.
        y = L['brand_y']
        if L.get('brand_big'):
            d = ImageDraw.Draw(bg)
            rainbow = [RED, ORANGE, '#E0A800', GREEN, BLUE, PURPLE, PINK]
            centered(d, [(ch, rainbow[k % len(rainbow)]) for k, ch in enumerate('Little Color World')], font(84, 'Heavy'), y)
            centered(d, [('No ads', GREEN), (' · No in-app purchases', INK)], font(58, 'Heavy'), y + 115)
            return bg.convert('RGB')
        icon = Image.open(ICON).convert('RGBA').resize((150, 150), Image.LANCZOS)
        m = Image.new('L', icon.size, 0)
        ImageDraw.Draw(m).rounded_rectangle([0, 0, 149, 149], 34, fill=255)
        bg.paste(icon, ((L['W'] - 150) // 2, y), m)
        d = ImageDraw.Draw(bg)
        rainbow = [RED, ORANGE, '#E0A800', GREEN, BLUE, PURPLE, PINK]
        centered(d, [(ch, rainbow[k % len(rainbow)]) for k, ch in enumerate('Little Color World')], font(76, 'Heavy'), y + 175)
        centered(d, [('No ads · No in-app purchases', SOFT)], font(40, 'Semibold'), y + 280)
    return bg.convert('RGB')


def mask() -> Image.Image:
    m = Image.new('L', (L['W'], L['H']), 0)
    ImageDraw.Draw(m).rounded_rectangle(frame_box(), L['radius'], fill=255)
    return m.convert('RGB')


def centered(d: ImageDraw.ImageDraw, segs, f, y: int) -> None:
    widths = [d.textlength(t, font=f) for t, _ in segs]
    x = (L['W'] - sum(widths)) / 2
    for (t, c), w in zip(segs, widths):
        d.text((x, y), t, font=f, fill=c)
        x += w


def caption(segs, sub, page=None) -> Image.Image:
    img = Image.new('RGBA', (L['W'], L['H']), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    if page:
        x0, y0, x1, y1 = frame_box()
        d.rectangle([0, 0, L['W'], y0], fill=page)
        d.rectangle([0, y1, L['W'], L['H']], fill=page)
    if 'plain' in L:
        if not page:
            # The rubbed colour glows a little past the page's bottom edge: fade it into the white below.
            y1 = frame_box()[3]
            for i in range(48):
                d.line([(0, y1 - i), (L['W'], y1 - i)], fill=(255, 255, 255, round(255 * (1 - i / 48))))
        centered(d, segs, font(L['head'][0], 'Heavy'), L['head'][1])
        return img
    if sub:
        centered(d, segs, font(L['head'][0], 'Heavy'), L['head'][1])
        centered(d, [(sub, SOFT)], font(L['sub'][0], 'Semibold'), L['sub'][1])
    else:
        centered(d, segs, font(L['solo'][0], 'Heavy'), L['solo'][1])
    return img


def end_card() -> Image.Image:
    card = sky().convert('RGBA')
    d = ImageDraw.Draw(card)
    side, top = L['icon']
    icon = Image.open(ICON).convert('RGBA').resize((side, side), Image.LANCZOS)
    m = Image.new('L', icon.size, 0)
    ImageDraw.Draw(m).rounded_rectangle([0, 0, side - 1, side - 1], round(side * 0.224), fill=255)
    card.paste(icon, ((L['W'] - side) // 2, top), m)
    # The app's name with its letters in rainbow colours, like the title on Home.
    title = 'Little Color World'
    f = font(L['title'][0], 'Heavy')
    rainbow = [RED, ORANGE, '#E0A800', GREEN, BLUE, PURPLE, PINK]
    letters = [(ch, rainbow[k % len(rainbow)]) for k, ch in enumerate(title)]
    centered(d, letters, f, L['title'][1])
    centered(d, [(L.get('line', 'Coloring and learning games for ages 2 to 5'), SOFT)], font(L['tagline'][0], 'Semibold'), L['tagline'][1])
    bf = font(L['badge'][0], 'Heavy')
    pad, h, gap = 40, L['badge'][2], 24
    widths = [d.textlength(b, font=bf) + 2 * pad + 52 for b in BADGES]
    if L.get('badges_down'):
        # One badge per row, centred (a vertical clip is too narrow for a row of three).
        for i, (b, w) in enumerate(zip(BADGES, widths)):
            x, y = (L['W'] - w) / 2, L['badge'][1] + i * (h + gap)
            d.rounded_rectangle([x, y, x + w, y + h], h / 2, fill='#FFFFFF', outline='#E5CF9C', width=3)
            cx, cy = x + pad + 14, y + h / 2
            d.line([(cx - 14, cy), (cx - 4, cy + 11), (cx + 16, cy - 13)], fill=GREEN, width=9, joint='curve')
            d.text((x + pad + 52, y + h / 2), b, font=bf, fill=INK, anchor='lm')
        return card.convert('RGB')
    x = (L['W'] - sum(widths) - gap * (len(BADGES) - 1)) / 2
    y = L['badge'][1]
    for b, w in zip(BADGES, widths):
        d.rounded_rectangle([x, y, x + w, y + h], h / 2, fill='#FFFFFF', outline='#E5CF9C', width=3)
        cx, cy = x + pad + 14, y + h / 2
        d.line([(cx - 14, cy), (cx - 4, cy + 11), (cx + 16, cy - 13)], fill=GREEN, width=9, joint='curve')
        d.text((x + pad + 52, y + h / 2), b, font=bf, fill=INK, anchor='lm')
        x += w + gap
    return card.convert('RGB')


def main(video: str, cuts: str, out: str) -> None:
    global L
    L = LAYOUTS['full' if video in FULL else 'phone' if video.startswith('phone') else 'mystery' if video in ('clip-hiding', 'clip-draw', 'clip-words', 'clip-trace') else 'vertical' if video.startswith('clip') else 'ipad']
    story = STORIES[video]
    # "from-to[@take][#x/y/w/h]": a second take, and a crop of the screen (shares of the landscape take).
    parts = [c.split('#', 1) for c in cuts.split(',')]
    crops = [[float(v) for v in p[1].split('/')] if len(p) > 1 else None for p in parts]
    takes = [p[0].split('@', 1)[1] if '@' in p[0] else None for p in parts]
    spans = [tuple(float(v) for v in p[0].split('@')[0].split('-')) for p in parts]
    if len(spans) != len(story):
        sys.exit(f'video {video} has {len(story)} shots, got {len(spans)} cuts')
    o = Path(out)
    o.mkdir(parents=True, exist_ok=True)
    background().save(o / 'background.png')
    mask().save(o / 'mask.png')
    end_card().save(o / 'end.png')
    end_seconds = L.get('end_seconds') or END_SECONDS[L is LAYOUTS['vertical']]
    fade = L.get('fade', FADE)
    shots = []
    path = ''
    for k, (entry, (a, b), take, crop) in enumerate(zip(story, spans, takes, crops)):
        zoom = None
        if entry is not SAME:
            segs, sub, zoom, *page = entry
            path = str(o / f'caption-{k + 1}.png')
            caption(segs, sub, *page).save(path)
        shot = {'from': a, 'to': b, 'caption': path}
        if take:
            shot['take'] = str(Path(take).resolve())
        if crop:
            shot['crop'] = crop
        if zoom:
            shot['zoom'] = list(zoom)
        shots.append(shot)
    plan = {
        'background': str(o / 'background.png'), 'mask': str(o / 'mask.png'), 'frame': list(L['frame']), 'fade': fade,
        'shots': shots, 'end': {'image': str(o / 'end.png'), 'seconds': end_seconds},
    }
    (o / 'plan.json').write_text(json.dumps(plan, indent=1))
    length = sum(b - a - fade for a, b in spans) + end_seconds
    print(f'wrote {o}/plan.json: {length:.2f} s')


if __name__ == '__main__':
    main(*sys.argv[1:4])
