"""The App Store preview videos' storyboards (docs/ASO.md "App preview videos"): the caption over each shot, and the
pictures `preview story` puts together: the sunny background with the app's frame, the captions and the end card.

Usage: python3 story.py <video> <cuts> <out dir>
  video  1, 2 or 3 (STORIES below)
  cuts   where each shot is in the take, seconds: "from-to,from-to,..." (one per shot, in order)
Writes the pictures and <out dir>/plan.json; then `preview story <take.mp4> <out.mp4> <out dir>/plan.json <music.wav>`.
"""
import json
import sys
from pathlib import Path

from PIL import Image, ImageDraw, ImageFilter, ImageFont

W, H = 1600, 1200
INK = '#2A2733'
SOFT = '#6E6152'
FONT = '/System/Library/Fonts/SFNSRounded.ttf'
RED, ORANGE, GREEN, BLUE, PURPLE, PINK = '#E8453C', '#FF8A1F', '#3DBE6B', '#3A7BEB', '#8A5CE6', '#FF3D8B'
ICON = Path(__file__).resolve().parents[2] / 'assets/icon.png'

# The app's screen in the video: 4:3 like the iPad, under the caption.
FRAME = (176, 222, 1248, 936)
RADIUS = 40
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
}
BADGES = ['No ads', 'No in-app purchases', 'Works offline']


def font(size: int, weight: str) -> ImageFont.FreeTypeFont:
    f = ImageFont.truetype(FONT, size)
    f.set_variation_by_name(weight)
    return f


def sky() -> Image.Image:
    """Warm sunny gradient, like the app's Sunny Meadow sky (as in the screenshots)."""
    top, bottom = (255, 226, 140), (255, 246, 220)
    bg = Image.new('RGB', (W, H))
    d = ImageDraw.Draw(bg)
    for y in range(H):
        t = y / (H - 1)
        d.line([(0, y), (W, y)], fill=tuple(round(a + (b - a) * t) for a, b in zip(top, bottom)))
    return bg


def frame_box() -> list[int]:
    x, y, w, h = FRAME
    return [x, y, x + w - 1, y + h - 1]


def background() -> Image.Image:
    """The sky with a soft shadow and a white rim where the app's screen goes."""
    bg = sky().convert('RGBA')
    shadow = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    x0, y0, x1, y1 = frame_box()
    ImageDraw.Draw(shadow).rounded_rectangle([x0, y0 + 14, x1, y1 + 14], RADIUS + 6, fill=(120, 80, 0, 70))
    bg = Image.alpha_composite(bg, shadow.filter(ImageFilter.GaussianBlur(22)))
    ImageDraw.Draw(bg).rounded_rectangle([x0 - 8, y0 - 8, x1 + 8, y1 + 8], RADIUS + 8, fill='#FFFFFF')
    return bg.convert('RGB')


def mask() -> Image.Image:
    m = Image.new('L', (W, H), 0)
    ImageDraw.Draw(m).rounded_rectangle(frame_box(), RADIUS, fill=255)
    return m.convert('RGB')


def centered(d: ImageDraw.ImageDraw, segs, f, y: int) -> None:
    widths = [d.textlength(t, font=f) for t, _ in segs]
    x = (W - sum(widths)) / 2
    for (t, c), w in zip(segs, widths):
        d.text((x, y), t, font=f, fill=c)
        x += w


def caption(segs, sub) -> Image.Image:
    img = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    if sub:
        centered(d, segs, font(78, 'Heavy'), 28)
        centered(d, [(sub, SOFT)], font(40, 'Semibold'), 128)
    else:
        centered(d, segs, font(88, 'Heavy'), 52)
    return img


def end_card() -> Image.Image:
    card = sky().convert('RGBA')
    d = ImageDraw.Draw(card)
    icon = Image.open(ICON).convert('RGBA').resize((340, 340), Image.LANCZOS)
    m = Image.new('L', icon.size, 0)
    ImageDraw.Draw(m).rounded_rectangle([0, 0, 339, 339], 76, fill=255)
    card.paste(icon, ((W - 340) // 2, 170), m)
    # The app's name with its letters in rainbow colours, like the title on Home.
    title = 'Little Color World'
    f = font(104, 'Heavy')
    rainbow = [RED, ORANGE, '#E0A800', GREEN, BLUE, PURPLE, PINK]
    letters = [(ch, rainbow[k % len(rainbow)]) for k, ch in enumerate(title)]
    centered(d, letters, f, 560)
    centered(d, [('Coloring and learning games for ages 2 to 5', SOFT)], font(46, 'Semibold'), 710)
    bf = font(42, 'Heavy')
    pad, h, gap = 40, 86, 24
    widths = [d.textlength(b, font=bf) + 2 * pad + 52 for b in BADGES]
    x = (W - sum(widths) - gap * (len(BADGES) - 1)) / 2
    y = 860
    for b, w in zip(BADGES, widths):
        d.rounded_rectangle([x, y, x + w, y + h], h / 2, fill='#FFFFFF', outline='#E5CF9C', width=3)
        cx, cy = x + pad + 14, y + h / 2
        d.line([(cx - 14, cy), (cx - 4, cy + 11), (cx + 16, cy - 13)], fill=GREEN, width=9, joint='curve')
        d.text((x + pad + 52, y + h / 2), b, font=bf, fill=INK, anchor='lm')
        x += w + gap
    return card.convert('RGB')


def main(video: str, cuts: str, out: str) -> None:
    story = STORIES[video]
    spans = [tuple(float(v) for v in c.split('-')) for c in cuts.split(',')]
    if len(spans) != len(story):
        sys.exit(f'video {video} has {len(story)} shots, got {len(spans)} cuts')
    o = Path(out)
    o.mkdir(parents=True, exist_ok=True)
    background().save(o / 'background.png')
    mask().save(o / 'mask.png')
    end_card().save(o / 'end.png')
    shots = []
    path = ''
    for k, (entry, (a, b)) in enumerate(zip(story, spans)):
        zoom = None
        if entry is not SAME:
            segs, sub, zoom = entry
            path = str(o / f'caption-{k + 1}.png')
            caption(segs, sub).save(path)
        shot = {'from': a, 'to': b, 'caption': path}
        if zoom:
            shot['zoom'] = list(zoom)
        shots.append(shot)
    plan = {
        'background': str(o / 'background.png'), 'mask': str(o / 'mask.png'), 'frame': list(FRAME), 'fade': FADE,
        'shots': shots, 'end': {'image': str(o / 'end.png'), 'seconds': 3.2},
    }
    (o / 'plan.json').write_text(json.dumps(plan, indent=1))
    length = sum(b - a - FADE for a, b in spans) + 3.2
    print(f'wrote {o}/plan.json: {length:.2f} s')


if __name__ == '__main__':
    main(*sys.argv[1:4])
