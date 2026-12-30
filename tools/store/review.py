"""App Store review posts (docs/MARKETING.md "Review quotes"): an Instagram image (1080 x 1350), an X image (1600 x 900)
and the pictures for a vertical clip (1080 x 1920: TikTok, Shorts, Reels). Real reviews only, in the parents' own words:
a quote may be shortened to whole phrases, never reworded. No price or date, so they stay true.

Usage: python3 tools/store/review.py <repo root> <out dir> <clip work dir>     (needs Pillow)
Then:  python3 tools/store/bouncy.py <clip dir>/music.wav <seconds it prints>
       PREVIEW_SIZE=1080,1920 <preview> story store/ios/app-preview/1-color-1600x1200.mp4 <out.mp4> <clip dir>/plan.json <clip dir>/music.wav
The clip's footage is the app's frame cut out of the App Store preview video, so no new recording is needed.
"""
import json
import math
import sys
from pathlib import Path

from PIL import Image, ImageDraw, ImageFilter, ImageFont

R, OUT, CLIP = Path(sys.argv[1]), Path(sys.argv[2]), Path(sys.argv[3])
INK, SOFT, EDGE = '#2A2733', '#6E6152', '#F1D9A0'
RED, ORANGE, GOLD, GREEN, BLUE, PURPLE, PINK = '#E8453C', '#FF8A1F', '#F5B82E', '#3DBE6B', '#3A7BEB', '#8A5CE6', '#FF3D8B'
RAINBOW = [RED, ORANGE, GOLD, GREEN, BLUE, PURPLE, PINK]
# Quote lines as (text, colour) runs, and who said it.
NO_ADS = [[('“Finally an app', INK)], [('with ', INK), ('no ads', GREEN), (',', INK)], [('purchases or', INK)], [('subscription!”', INK)]]
NO_ADS_WIDE = [[('“Finally an app with', INK)], [('no ads', GREEN), (', purchases', INK)], [('or subscription!”', INK)]]
LOVING = [[('“My kids are', INK)], [('loving it!”', PINK)]]


def font(size, weight):
    f = ImageFont.truetype('/System/Library/Fonts/SFNSRounded.ttf', size)
    f.set_variation_by_name(weight)
    return f


def background(w, h, top=(255, 226, 140), bottom=(255, 246, 220)):
    bg = Image.new('RGB', (w, h))
    d = ImageDraw.Draw(bg)
    for y in range(h):
        t = y / (h - 1)
        d.line([(0, y), (w, y)], fill=tuple(round(a + (b - a) * t) for a, b in zip(top, bottom)))
    return bg.convert('RGBA')


def runs(d, segs, f, y, cx=None, x=None):
    ws = [d.textlength(t, font=f) for t, _ in segs]
    x = cx - sum(ws) / 2 if x is None else x
    for (t, c), w in zip(segs, ws):
        d.text((x, y), t, font=f, fill=c)
        x += w


def lines(d, quote, size, y, cx=None, x=None):
    f = font(size, 'Black')
    for segs in quote:
        runs(d, segs, f, y, cx, x)
        y += round(size * 1.14)
    return y


def stars(img, y, r, cx=None, x=None):
    """Five stars, drawn big and scaled down for smooth edges."""
    gap, k = r * 2.35, 4
    w = gap * 4 + 2 * r
    x = cx - w / 2 if x is None else x
    big = Image.new('RGBA', (round(w * k) + 8, round(2 * r * k) + 8), (0, 0, 0, 0))
    d = ImageDraw.Draw(big)
    for i in range(5):
        c = (r + i * gap) * k + 4
        pts = [(c + (r if j % 2 == 0 else r * 0.46) * k * math.sin(j * math.pi / 5),
                r * k + 4 - (r if j % 2 == 0 else r * 0.46) * k * math.cos(j * math.pi / 5)) for j in range(10)]
        d.polygon(pts, fill='#FFA41C')
    small = big.resize((big.width // k, big.height // k), Image.LANCZOS)
    img.alpha_composite(small, (round(x), round(y)))
    return y + 2 * r


def name(d, y, size, cx=None, x=None, edge=True):
    f, text, i = font(size, 'Black'), 'Little Color World', 0
    x = cx - d.textlength(text, font=f) / 2 if x is None else x
    for only_edge in ([True, False] if edge else [False]):
        px, i = x, 0
        for ch in text:
            if ch != ' ':
                if only_edge:
                    d.text((px, y), ch, font=f, fill='#FFFFFF', stroke_width=max(4, size // 9), stroke_fill='#FFFFFF')
                else:
                    d.text((px, y), ch, font=f, fill=RAINBOW[i % 7])
                i += 1
            px += d.textlength(ch, font=f)


def card(img, box, radius):
    """A white rounded card with a soft shadow."""
    x0, y0, x1, y1 = box
    sh = Image.new('RGBA', img.size, (120, 80, 20, 0))
    a = Image.new('L', img.size, 0)
    ImageDraw.Draw(a).rounded_rectangle([x0, y0 + 12, x1, y1 + 12], radius, fill=70)
    sh.putalpha(a.filter(ImageFilter.GaussianBlur(22)))
    img.alpha_composite(sh)
    ImageDraw.Draw(img).rounded_rectangle(box, radius, fill='#FFFFFF', outline=EDGE, width=4)


def unicorn(size):
    """The colored unicorn from the App Store screenshot, as a sticker with a white edge and a soft shadow."""
    im = Image.open(R / 'store/ios/ipad-13/02-for-parents.png').convert('RGBA').crop((583, 756, 1798, 1984))
    w, h = im.size
    for xy in [(0, 0), (w - 1, 0), (0, h - 1), (w - 1, h - 1)]:
        ImageDraw.floodfill(im, xy, (255, 255, 255, 0), thresh=60)
    im = im.crop(im.getchannel('A').point(lambda v: 255 if v else 0).getbbox())
    s = size / max(im.size)
    im = im.resize((round(im.width * s), round(im.height * s)), Image.LANCZOS)
    pad = 60
    a = Image.new('L', (im.width + pad * 2, im.height + pad * 2), 0)
    a.paste(im.getchannel('A'), (pad, pad))
    # Grown with a blur and a threshold, so the white edge is round, not square.
    edge = a.filter(ImageFilter.GaussianBlur(9)).point(lambda v: 255 if v > 12 else 0).filter(ImageFilter.GaussianBlur(1.5))
    out = Image.new('RGBA', a.size, (120, 80, 20, 0))
    out.putalpha(edge.filter(ImageFilter.GaussianBlur(12)).point(lambda v: int(v * 0.35)))
    white = Image.new('RGBA', a.size, (255, 255, 255, 255))
    white.putalpha(edge)
    out.alpha_composite(white)
    out.alpha_composite(im, (pad, pad))
    return out


def by(d, who, y, size, cx=None, x=None):
    runs(d, [(who, INK), (' · App Store review', SOFT)], font(size, 'Heavy'), y, cx, x)


def instagram():
    img = background(1080, 1350)
    d = ImageDraw.Draw(img)
    name(d, 70, 60, cx=540)
    card(img, (60, 180, 1020, 810), 56)
    y = stars(img, 226, 32, cx=540)
    y = lines(d, NO_ADS, 86, y + 24, cx=540)
    by(d, 'shala14', 740, 36, cx=540)
    art = unicorn(470)
    img.alpha_composite(art, ((1080 - art.width) // 2, 1310 - art.height + 40))
    p = OUT / 'review-no-ads-1080x1350.png'
    img.convert('RGB').save(p, optimize=True)
    print(p)


def x_post():
    img = background(1600, 900)
    d = ImageDraw.Draw(img)
    name(d, 64, 60, x=80)
    card(img, (70, 190, 1090, 800), 56)
    y = stars(img, 250, 32, x=130)
    lines(d, NO_ADS_WIDE, 88, y + 40, x=130)
    by(d, 'shala14', 710, 36, x=130)
    art = unicorn(520)
    img.alpha_composite(art, (1600 - art.width + 20, 250))
    p = OUT / 'review-no-ads-x-1600x900.png'
    img.convert('RGB').save(p, optimize=True)
    print(p)


W, H = 1080, 1920
FRAME = (40, 690, 1000, 750)
FADE, END = 0.45, 3.0
SHOTS = [(NO_ADS_WIDE, 86, 'shala14', 12.1, 17.8, [1, 1]), (LOVING, 120, 'Timodej', 19.7, 23.1, [1, 1.05])]
# The app's frame in the App Store preview video (176, 222, 1248 x 936), a little inside its edge.
CROP = [184 / 1600, 228 / 1200, 1232 / 1600, 924 / 1200]


def clip():
    CLIP.mkdir(parents=True, exist_ok=True)
    bg = background(W, H)
    x, y, w, h = FRAME
    card(bg, (x - 8, y - 8, x + w + 8, y + h + 8), 56)
    name(ImageDraw.Draw(bg), 1490, 84, cx=W / 2)
    bg.convert('RGB').save(CLIP / 'background.png')
    m = Image.new('L', (W, H), 0)
    ImageDraw.Draw(m).rounded_rectangle([x + 1, y + 1, x + w - 3, y + h - 3], 48, fill=255)  # inside the footage: no dark edge
    m.convert('RGB').save(CLIP / 'mask.png')
    shots = []
    for i, (quote, size, who, a, b, zoom) in enumerate(SHOTS):
        img = Image.new('RGBA', (W, H), (0, 0, 0, 0))
        d = ImageDraw.Draw(img)
        yy = stars(img, 180, 34, cx=W / 2)
        yy = lines(d, quote, size, yy + 24, cx=W / 2)
        by(d, who, max(yy + 14, 590), 38, cx=W / 2)
        p = CLIP / f'caption-{i}.png'
        img.save(p)
        shots.append({'from': a, 'to': b, 'caption': str(p), 'crop': CROP, 'zoom': zoom})
    end = background(W, H)
    d = ImageDraw.Draw(end)
    icon = Image.open(R / 'assets/icon.png').convert('RGBA').resize((340, 340), Image.LANCZOS)
    im = Image.new('L', icon.size, 0)
    ImageDraw.Draw(im).rounded_rectangle([0, 0, 339, 339], 76, fill=255)
    end.paste(icon, ((W - 340) // 2, 380), im)
    name(d, 780, 104, cx=W / 2)
    runs(d, [('Coloring and learning for ages 2 to 5', SOFT)], font(46, 'Bold'), 920, cx=W / 2)
    f, yy = font(48, 'Heavy'), 1030
    for t in ['No ads', 'No in-app purchases', 'Works offline']:
        bw = d.textlength(t, font=f) + 150
        bx = (W - bw) / 2
        d.rounded_rectangle([bx, yy, bx + bw, yy + 92], 46, fill='#FFFFFF', outline=EDGE, width=3)
        d.line([(bx + 40, yy + 48), (bx + 53, yy + 61), (bx + 78, yy + 32)], fill=GREEN, width=9, joint='curve')
        d.text((bx + 100, yy + 46), t, font=f, fill=INK, anchor='lm')
        yy += 116
    runs(d, [('Search it on the App Store', PURPLE)], font(52, 'Black'), yy + 20, cx=W / 2)
    end.convert('RGB').save(CLIP / 'end.png')
    plan = {'background': str(CLIP / 'background.png'), 'mask': str(CLIP / 'mask.png'), 'frame': list(FRAME), 'fade': FADE,
            'shots': shots, 'end': {'image': str(CLIP / 'end.png'), 'seconds': END}}
    (CLIP / 'plan.json').write_text(json.dumps(plan, indent=1))
    print(f"{sum(s['to'] - s['from'] - FADE for s in shots) + END:.2f}")


if __name__ == '__main__':
    OUT.mkdir(parents=True, exist_ok=True)
    instagram()
    x_post()
    clip()
