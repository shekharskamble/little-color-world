"""X (Twitter) header, 1500 x 500: the rainbow name, a line and the parent promise on the sunny meadow yellow, with the
coloured unicorn and Sail Dino from the App Store screenshots as stickers on the right.
Usage: python3 xheader.py <repo root> <out.png>"""
import sys
from pathlib import Path

from PIL import Image, ImageDraw, ImageFilter, ImageFont

R = Path(sys.argv[1])
OUT = sys.argv[2]
W, H = 1500, 500
INK = '#2A2733'
SOFT = '#6E6152'
FONT = '/System/Library/Fonts/SFNSRounded.ttf'
RAINBOW = ['#E8453C', '#FF8A1F', '#F5B82E', '#3DBE6B', '#3A7BEB', '#8A5CE6', '#FF3D8B']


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


def sticker(src, box, height):
    """The picture inside `box` of a screenshot, its white page removed (flood fill from the corners, so white parts
    inside the outline stay), then a white sticker edge and a soft shadow."""
    im = Image.open(src).convert('RGBA').crop(box)
    w, h = im.size
    for xy in [(0, 0), (w - 1, 0), (0, h - 1), (w - 1, h - 1)]:
        ImageDraw.floodfill(im, xy, (255, 255, 255, 0), thresh=60)
    alpha = im.getchannel('A').point(lambda a: 255 if a > 0 else 0)
    im.putalpha(alpha)
    im = im.crop(alpha.getbbox())
    s = height / im.height
    im = im.resize((round(im.width * s), height), Image.LANCZOS)
    pad = 24
    a = Image.new('L', (im.width + pad * 2, im.height + pad * 2), 0)
    a.paste(im.getchannel('A'), (pad, pad))
    edge = a.filter(ImageFilter.MaxFilter(15)).filter(ImageFilter.GaussianBlur(1.2))
    out = Image.new('RGBA', a.size, (0, 0, 0, 0))
    shadow = Image.new('RGBA', a.size, (120, 80, 20, 0))
    shadow.putalpha(edge.filter(ImageFilter.GaussianBlur(10)).point(lambda v: int(v * 0.35)))
    out.alpha_composite(shadow, (0, 6))
    white = Image.new('RGBA', a.size, (255, 255, 255, 255))
    white.putalpha(edge)
    out.alpha_composite(white)
    out.alpha_composite(im, (pad, pad))
    return out


bg = background()
d = ImageDraw.Draw(bg)

# Text block: clear of the avatar (bottom left) and of the top and bottom strips phones crop.
x0 = 300
title = 'Little Color World'
tf = font(66, 'Black')
x = x0
y = 128
i = 0
for ch in title:
    if ch == ' ':
        x += d.textlength(' ', font=tf)
        continue
    # A soft white edge behind each letter, like the app's rainbow title.
    d.text((x, y), ch, font=tf, fill='#FFFFFF', stroke_width=7, stroke_fill='#FFFFFF')
    d.text((x, y), ch, font=tf, fill=RAINBOW[i % len(RAINBOW)])
    x += d.textlength(ch, font=tf)
    i += 1

d.text((x0 + 4, 226), 'A calm coloring app for ages 2 to 5', font=font(33, 'Bold'), fill=INK)

# Promise pills.
bf = font(22, 'Bold')
bx, by = x0, 286
for label in ['No ads', 'No in-app purchases', 'No tracking']:
    tw = d.textlength(label, font=bf)
    w = tw + 30 + 34
    d.rounded_rectangle([bx, by, bx + w, by + 42], radius=21, fill='#FFFFFF', outline='#F1D9A0', width=2)
    cx = bx + 22
    d.line([(cx - 8, by + 22), (cx - 2, by + 28), (cx + 9, by + 14)], fill='#3DBE6B', width=5, joint='curve')
    d.text((bx + 40, by + 8), label, font=bf, fill=INK)
    bx += w + 12

d.text((x0 + 4, 350), 'iPhone + iPad  ·  littlecolorworld.app', font=font(22, 'Semibold'), fill=SOFT)

# Stickers on the right.
shots = R / 'store/ios/ipad-13'
dino = sticker(shots / '03-tap-to-color.png', (608, 769, 1786, 1984), 290)
uni = sticker(shots / '02-for-parents.png', (583, 756, 1798, 1984), 320)
bg.alpha_composite(dino, (905, 118))
bg.alpha_composite(uni, (W - uni.width - 20, 72))

bg.convert('RGB').save(OUT, optimize=True)
print(OUT, bg.size)
