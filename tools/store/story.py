"""The App Store preview videos' storyboards (docs/ASO.md "App preview videos"): the caption over each shot, and the
pictures `preview story` puts together: the sunny background with the app's frame, the captions and the end card.

Usage: python3 story.py <video> <cuts> <out dir>
  video  1, 2 or 3 (STORIES below, iPad 1600 x 1200), or phone (the iPhone 6.9" video, 1920 x 886: run `preview` with
         PREVIEW_SIZE=1920,886)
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
             'icon': (340, 170), 'title': (104, 560), 'tagline': (46, 710), 'badge': (42, 860, 86)},
    # iPhone 6.9" landscape app preview. The frame has the phone screen's shape (2868 x 1320).
    'phone': {'W': 1920, 'H': 886, 'frame': (210, 162, 1499, 690), 'radius': 54,
              'head': (66, 14), 'sub': (34, 98), 'solo': (74, 40),
              'icon': (250, 120), 'title': (92, 400), 'tagline': (40, 530), 'badge': (38, 640, 76),
              'line': '600+ pictures and 8 activities for ages 2 to 5'},
}
L = LAYOUTS['ipad']
FADE = 0.45

SAME = None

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
}
BADGES = ['No ads', 'No in-app purchases', 'Works offline']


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
    r = L['radius']
    bg = sky().convert('RGBA')
    shadow = Image.new('RGBA', bg.size, (0, 0, 0, 0))
    x0, y0, x1, y1 = frame_box()
    ImageDraw.Draw(shadow).rounded_rectangle([x0, y0 + 14, x1, y1 + 14], r + 6, fill=(120, 80, 0, 70))
    bg = Image.alpha_composite(bg, shadow.filter(ImageFilter.GaussianBlur(22)))
    ImageDraw.Draw(bg).rounded_rectangle([x0 - 8, y0 - 8, x1 + 8, y1 + 8], r + 8, fill='#FFFFFF')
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


def caption(segs, sub) -> Image.Image:
    img = Image.new('RGBA', (L['W'], L['H']), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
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
    L = LAYOUTS['phone' if video == 'phone' else 'ipad']
    story = STORIES[video]
    takes = [c.split('@', 1)[1] if '@' in c else None for c in cuts.split(',')]
    spans = [tuple(float(v) for v in c.split('@')[0].split('-')) for c in cuts.split(',')]
    if len(spans) != len(story):
        sys.exit(f'video {video} has {len(story)} shots, got {len(spans)} cuts')
    o = Path(out)
    o.mkdir(parents=True, exist_ok=True)
    background().save(o / 'background.png')
    mask().save(o / 'mask.png')
    end_card().save(o / 'end.png')
    shots = []
    path = ''
    for k, (entry, (a, b), take) in enumerate(zip(story, spans, takes)):
        zoom = None
        if entry is not SAME:
            segs, sub, zoom = entry
            path = str(o / f'caption-{k + 1}.png')
            caption(segs, sub).save(path)
        shot = {'from': a, 'to': b, 'caption': path}
        if take:
            shot['take'] = str(Path(take).resolve())
        if zoom:
            shot['zoom'] = list(zoom)
        shots.append(shot)
    plan = {
        'background': str(o / 'background.png'), 'mask': str(o / 'mask.png'), 'frame': list(L['frame']), 'fade': FADE,
        'shots': shots, 'end': {'image': str(o / 'end.png'), 'seconds': 3.2},
    }
    (o / 'plan.json').write_text(json.dumps(plan, indent=1))
    length = sum(b - a - FADE for a, b in spans) + 3.2
    print(f'wrote {o}/plan.json: {length:.2f} s')


if __name__ == '__main__':
    main(*sys.argv[1:4])
