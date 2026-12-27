"""Pinterest pins, 1000 x 1500: a headline, a coloured picture or a real screen from the App Store screenshots, the
parent promise and "Search Little Color World", on the sunny meadow yellow (docs/ASO.md "Pinterest pins"). No price or
date, so they stay true. Usage: python3 tools/store/pins.py <repo root> <out dir>"""
import sys
from pathlib import Path

from PIL import Image, ImageDraw, ImageFilter, ImageFont

R = Path(sys.argv[1])
OUT = Path(sys.argv[2])
W, H = 1000, 1500
INK = '#2A2733'
SOFT = '#6E6152'
FONT = '/System/Library/Fonts/SFNSRounded.ttf'
RED, ORANGE, GOLD, GREEN, BLUE, PURPLE, PINK = '#E8453C', '#FF8A1F', '#F5B82E', '#3DBE6B', '#3A7BEB', '#8A5CE6', '#FF3D8B'
RAINBOW = [RED, ORANGE, GOLD, GREEN, BLUE, PURPLE, PINK]
SHOTS = R / 'store/ios/ipad-13'

# (file, headline lines as (text, colour) segments, subline, picture). A picture is ('sticker', screenshot, crop box) for a
# coloured page cut out of its white card, or ('screen', screenshot, crop box) for the app's screen with rounded corners.
PINS = [
    ('pin-1-no-ads', [[('A coloring app', INK)], [('with ', INK), ('no ads', GREEN)]], 'Made for ages 2 to 5',
     ('sticker', '02-for-parents.png', (583, 756, 1798, 1984))),
    ('pin-2-activities', [[('8 activities', PURPLE)], [('in one app', INK)]], 'Color, trace, dot to dot, puzzles and more',
     ('screen', '01-eight-activities.png', (300, 494, 2440, 2050))),
    ('pin-3-rainy-day', [[('Rainy day idea', INK)], [('for ', INK), ('toddlers', ORANGE)]], 'Tap to color: no mess, no wrong answers',
     ('sticker', '03-tap-to-color.png', (608, 769, 1786, 1984))),
    ('pin-4-pictures', [[('600+ pictures', ORANGE)], [('to color', INK)]], '18 themes, all included',
     ('screen', '04-library.png', (300, 494, 2440, 2050))),
    # Second set (2026-12-27): the situations parents search for.
    ('pin-5-quiet-time', [[('Quiet time', BLUE), (' activity', INK)], [('for ages 2 to 5', INK)]], 'Matching paints glow: no reading needed',
     ('screen', '05-color-by-number.png', (300, 494, 2440, 2050))),
    ('pin-6-car-trip', [[('Car trip', ORANGE), (' activity', INK)], [('that works ', INK), ('offline', GREEN)]], 'No Wi-Fi needed. Rub to reveal a hidden picture',
     ('screen', '06-magic-reveal.png', (300, 494, 2440, 2050))),
    ('pin-7-screen-time', [[('Screen time', INK)], [('without ', INK), ('ads', GREEN)]], 'No ads, no in-app purchases, no tracking',
     ('screen', '08-puzzles.png', (300, 494, 2440, 2050))),
    ('pin-8-dot-to-dot', [[('Dot to dot', ORANGE)], [('for ', INK), ('preschoolers', PURPLE)]], 'Join 1, 2, 3 and the picture appears',
     ('screen', '07-dot-to-dot.png', (300, 494, 2440, 2050))),
]
PROMISE = ['No ads', 'No in-app purchases', 'Works offline']


def font(size, weight):
    f = ImageFont.truetype(FONT, size)
    f.set_variation_by_name(weight)
    return f


def background():
    top, bottom = (255, 226, 140), (255, 246, 220)
    bg = Image.new('RGB', (W, H))
    d = ImageDraw.Draw(bg)
    for y in range(H):
        t = y / (H - 1)
        d.line([(0, y), (W, y)], fill=tuple(round(a + (b - a) * t) for a, b in zip(top, bottom)))
    return bg.convert('RGBA')


def framed(im, pad, radius_extra=0):
    """`im` (RGBA) with a white edge `pad` wide following its shape and a soft shadow."""
    a = Image.new('L', (im.width + pad * 2, im.height + pad * 2), 0)
    a.paste(im.getchannel('A'), (pad, pad))
    edge = a.filter(ImageFilter.MaxFilter(pad // 2 * 2 + 1)).filter(ImageFilter.GaussianBlur(1.2))
    out = Image.new('RGBA', a.size, (0, 0, 0, 0))
    shadow = Image.new('RGBA', a.size, (120, 80, 20, 0))
    shadow.putalpha(edge.filter(ImageFilter.GaussianBlur(14)).point(lambda v: int(v * 0.35)))
    out.alpha_composite(shadow, (0, 8))
    white = Image.new('RGBA', a.size, (255, 255, 255, 255))
    white.putalpha(edge)
    out.alpha_composite(white)
    out.alpha_composite(im, (pad, pad))
    return out


def sticker(name, box, max_w, max_h):
    """A coloured page cut from its white card (flood fill from the corners keeps white parts inside the outline)."""
    im = Image.open(SHOTS / name).convert('RGBA').crop(box)
    w, h = im.size
    for xy in [(0, 0), (w - 1, 0), (0, h - 1), (w - 1, h - 1)]:
        ImageDraw.floodfill(im, xy, (255, 255, 255, 0), thresh=60)
    im.putalpha(im.getchannel('A').point(lambda a: 255 if a > 0 else 0))
    im = im.crop(im.getchannel('A').getbbox())
    s = min(max_w / im.width, max_h / im.height)
    im = im.resize((round(im.width * s), round(im.height * s)), Image.LANCZOS)
    return framed(im, 30)


def screen(name, box, max_w, max_h):
    """The app's screen from a screenshot, with rounded corners and a white frame."""
    im = Image.open(SHOTS / name).convert('RGBA').crop(box)
    s = min(max_w / im.width, max_h / im.height)
    im = im.resize((round(im.width * s), round(im.height * s)), Image.LANCZOS)
    mask = Image.new('L', im.size, 0)
    ImageDraw.Draw(mask).rounded_rectangle([0, 0, im.width - 1, im.height - 1], radius=36, fill=255)
    im.putalpha(mask)
    return framed(im, 16)


def centred(d, segs, f, y):
    widths = [d.textlength(t, font=f) for t, _ in segs]
    x = (W - sum(widths)) / 2
    for (t, c), w in zip(segs, widths):
        d.text((x, y), t, font=f, fill=c)
        x += w


def rainbow_name(d, y, size):
    f = font(size, 'Black')
    text = 'Little Color World'
    x = (W - d.textlength(text, font=f)) / 2
    i = 0
    for ch in text:
        if ch != ' ':
            d.text((x, y), ch, font=f, fill='#FFFFFF', stroke_width=6, stroke_fill='#FFFFFF')
            d.text((x, y), ch, font=f, fill=RAINBOW[i % len(RAINBOW)])
            i += 1
        x += d.textlength(ch, font=f)


def pills(d, y):
    f = font(26, 'Bold')
    ws = [d.textlength(t, font=f) + 70 for t in PROMISE]
    x = (W - sum(ws) - 14 * (len(ws) - 1)) / 2
    for t, w in zip(PROMISE, ws):
        d.rounded_rectangle([x, y, x + w, y + 50], radius=25, fill='#FFFFFF', outline='#F1D9A0', width=2)
        cx = x + 26
        d.line([(cx - 9, y + 26), (cx - 2, y + 33), (cx + 10, y + 17)], fill=GREEN, width=5, joint='curve')
        d.text((x + 46, y + 10), t, font=f, fill=INK)
        x += w + 14


def make(name, head, sub, pic):
    bg = background()
    d = ImageDraw.Draw(bg)
    rainbow_name(d, 70, 54)
    hf = font(92, 'Black')
    y = 170
    for line in head:
        centred(d, line, hf, y)
        y += 104
    centred(d, [(sub, SOFT)], font(36, 'Bold'), y + 14)
    # The picture fills the space between the subline and the promise.
    top, bottom = y + 90, 1215
    kind, file, box = pic
    art = sticker(file, box, 860, bottom - top) if kind == 'sticker' else screen(file, box, 900, bottom - top)
    bg.alpha_composite(art, ((W - art.width) // 2, top + (bottom - top - art.height) // 2))
    pills(d, 1250)
    centred(d, [('Search ', INK), ('Little Color World', PURPLE), (' on the App Store', INK)], font(36, 'Heavy'), 1340)
    centred(d, [('iPhone + iPad  ·  littlecolorworld.app', SOFT)], font(28, 'Semibold'), 1400)
    OUT.mkdir(parents=True, exist_ok=True)
    path = OUT / f'{name}-1000x1500.png'
    bg.convert('RGB').save(path, optimize=True)
    print(path)


def cover():
    """The profile cover, 1920 x 1080: the name, the line and the promise in the middle (Pinterest crops the cover to
    different shapes), with the Sail Dino and the unicorn either side."""
    CW, CH = 1920, 1080
    top, bottom = (255, 226, 140), (255, 246, 220)
    bg = Image.new('RGB', (CW, CH))
    d = ImageDraw.Draw(bg)
    for y in range(CH):
        t = y / (CH - 1)
        d.line([(0, y), (CW, y)], fill=tuple(round(a + (b - a) * t) for a, b in zip(top, bottom)))
    bg = bg.convert('RGBA')
    d = ImageDraw.Draw(bg)
    f = font(100, 'Black')
    text = 'Little Color World'
    x = (CW - d.textlength(text, font=f)) / 2
    i = 0
    for ch in text:
        if ch != ' ':
            d.text((x, 340), ch, font=f, fill='#FFFFFF', stroke_width=9, stroke_fill='#FFFFFF')
            d.text((x, 340), ch, font=f, fill=RAINBOW[i % len(RAINBOW)])
            i += 1
        x += d.textlength(ch, font=f)
    line = 'Toddler activities & coloring ideas'
    lf = font(56, 'Bold')
    d.text(((CW - d.textlength(line, font=lf)) / 2, 495), line, font=lf, fill=INK)
    bf = font(36, 'Bold')
    ws = [d.textlength(t, font=bf) + 92 for t in PROMISE]
    bx = (CW - sum(ws) - 18 * (len(ws) - 1)) / 2
    for t, w in zip(PROMISE, ws):
        d.rounded_rectangle([bx, 600, bx + w, 664], radius=32, fill='#FFFFFF', outline='#F1D9A0', width=3)
        kx = bx + 34
        d.line([(kx - 12, 633), (kx - 3, 642), (kx + 14, 621)], fill=GREEN, width=7, joint='curve')
        d.text((bx + 60, 612), t, font=bf, fill=INK)
        bx += w + 18
    dino = sticker('03-tap-to-color.png', (608, 769, 1786, 1984), 300, 330)
    uni = sticker('02-for-parents.png', (583, 756, 1798, 1984), 320, 330)
    bg.alpha_composite(dino, (60, (CH - dino.height) // 2 + 30))
    bg.alpha_composite(uni, (CW - uni.width - 50, (CH - uni.height) // 2 + 20))
    path = OUT / 'pinterest-cover-1920x1080.png'
    bg.convert('RGB').save(path, optimize=True)
    print(path)


for p in PINS:
    make(*p)
cover()
