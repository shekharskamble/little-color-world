"""YouTube channel banner, 2560 x 1440. YouTube shows all of it on TVs, the middle 2560 x 423 strip on computers and only
the centre 1546 x 423 on phones, so the name and promise sit in that centre box and the coloured Sail Dino and unicorn
(cut from the App Store screenshots) just outside it, still in the computer strip (docs/ASO.md "YouTube").
Usage: python3 tools/store/ytbanner.py <repo root> <out.png> [--guides]"""
import sys
from pathlib import Path

from PIL import Image, ImageDraw, ImageFilter, ImageFont

R = Path(sys.argv[1])
OUT = sys.argv[2]
GUIDES = '--guides' in sys.argv
W, H = 2560, 1440
SAFE_W, SAFE_H = 1546, 423
BAND_H = 423
INK = '#2A2733'
SOFT = '#6E6152'
FONT = '/System/Library/Fonts/SFNSRounded.ttf'
RAINBOW = ['#E8453C', '#FF8A1F', '#F5B82E', '#3DBE6B', '#3A7BEB', '#8A5CE6', '#FF3D8B']
SHOTS = R / 'store/ios/ipad-13'


def font(size, weight):
    f = ImageFont.truetype(FONT, size)
    f.set_variation_by_name(weight)
    return f


def background():
    top, bottom = (255, 222, 130), (255, 246, 220)
    bg = Image.new('RGB', (W, H))
    d = ImageDraw.Draw(bg)
    for y in range(H):
        t = y / (H - 1)
        d.line([(0, y), (W, y)], fill=tuple(round(a + (b - a) * t) for a, b in zip(top, bottom)))
    return bg.convert('RGBA')


def sticker(name, box, height):
    """A coloured page cut from its white card, with a white sticker edge and a soft shadow."""
    im = Image.open(SHOTS / name).convert('RGBA').crop(box)
    w, h = im.size
    for xy in [(0, 0), (w - 1, 0), (0, h - 1), (w - 1, h - 1)]:
        ImageDraw.floodfill(im, xy, (255, 255, 255, 0), thresh=60)
    im.putalpha(im.getchannel('A').point(lambda a: 255 if a > 0 else 0))
    im = im.crop(im.getchannel('A').getbbox())
    s = height / im.height
    im = im.resize((round(im.width * s), height), Image.LANCZOS)
    pad = 22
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
sx0, sy0 = (W - SAFE_W) // 2, (H - SAFE_H) // 2
cx = W // 2


def centred(text, f, y, fill):
    d.text((cx - d.textlength(text, font=f) / 2, y), text, font=f, fill=fill)


# The rainbow name.
tf = font(118, 'Black')
name = 'Little Color World'
x = cx - d.textlength(name, font=tf) / 2
i = 0
for ch in name:
    if ch != ' ':
        d.text((x, sy0 + 40), ch, font=tf, fill='#FFFFFF', stroke_width=9, stroke_fill='#FFFFFF')
        d.text((x, sy0 + 40), ch, font=tf, fill=RAINBOW[i % len(RAINBOW)])
        i += 1
    x += d.textlength(ch, font=tf)

centred('A calm coloring app for ages 2 to 5', font(54, 'Bold'), sy0 + 195, INK)

# The promise pills.
bf = font(36, 'Bold')
labels = ['No ads', 'No in-app purchases', 'No tracking', 'Works offline']
ws = [d.textlength(t, font=bf) + 92 for t in labels]
bx = cx - (sum(ws) + 18 * (len(ws) - 1)) / 2
by = sy0 + 290
for t, w in zip(labels, ws):
    d.rounded_rectangle([bx, by, bx + w, by + 64], radius=32, fill='#FFFFFF', outline='#F1D9A0', width=3)
    kx = bx + 34
    d.line([(kx - 12, by + 33), (kx - 3, by + 42), (kx + 14, by + 21)], fill='#3DBE6B', width=7, joint='curve')
    d.text((bx + 60, by + 12), t, font=bf, fill=INK)
    bx += w + 18

# The stickers: outside the phone box, inside the computer strip.
band_top = (H - BAND_H) // 2
dino = sticker('03-tap-to-color.png', (608, 769, 1786, 1984), 380)
uni = sticker('02-for-parents.png', (583, 756, 1798, 1984), 390)
bg.alpha_composite(dino, (sx0 - dino.width - 10, band_top + (BAND_H - dino.height) // 2))
bg.alpha_composite(uni, (sx0 + SAFE_W + 10, band_top + (BAND_H - uni.height) // 2))

if GUIDES:
    d.rectangle([0, band_top, W - 1, band_top + BAND_H], outline='#3A7BEB', width=4)
    d.rectangle([sx0, sy0, sx0 + SAFE_W, sy0 + SAFE_H], outline='#E8453C', width=4)

bg.convert('RGB').save(OUT, optimize=True)
print(OUT)
