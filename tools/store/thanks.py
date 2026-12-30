"""The "50+ downloads, thank you" posts (docs/MARKETING.md): an Instagram image (1080 x 1350), an X image (1600 x 900) and
the pictures for a vertical clip (1080 x 1920). Same look as review.py, whose drawing it uses. Only a true, rounded-down
number, and no price or date.

Usage: python3 tools/store/thanks.py <repo root> <out dir> <clip work dir>     (needs Pillow)
Then:  python3 tools/store/bouncy.py <clip dir>/music.wav <seconds it prints>
       PREVIEW_SIZE=1080,1920 <preview> story store/ios/app-preview/2-activities-1600x1200.mp4 <out.mp4> <clip dir>/plan.json <clip dir>/music.wav
"""
import json

from PIL import Image, ImageDraw, ImageFilter, ImageFont

import review as r
from review import BLUE, CLIP, CROP, FADE, FRAME, GREEN, H, INK, OUT, PINK, SOFT, W

NUMBER = '50+'
END = 3.4
# Caption lines and the stretch of the footage under them.
SHOTS = [
    ([[('I made a coloring app', INK)], [('for my ', INK), ('two kids', PINK)]], 4.15, 7.9),
    ([[('I hoped a few people', INK)], [('might ', INK), ('like it', BLUE)]], 16.2, 19.6),
    ([[(NUMBER + ' people', GREEN)], [('have downloaded it', INK)]], 11.1, 14.7),
]


def heart(size):
    """Apple's yellow heart, as in the captions. The emoji font has fixed sizes, so it is drawn at 160 and scaled."""
    f = ImageFont.truetype('/System/Library/Fonts/Apple Color Emoji.ttc', 160)
    im = Image.new('RGBA', (220, 220), (0, 0, 0, 0))
    ImageDraw.Draw(im).text((20, 20), '\U0001F49B', font=f, embedded_color=True)
    im = im.crop(im.getbbox())
    return im.resize((size, round(size * im.height / im.width)), Image.LANCZOS)


def monster(size):
    """The app icon's monster, arms open, as a sticker with a white edge and a soft shadow."""
    im = Image.open(r.R / 'assets/icon.png').convert('RGBA')
    w, h = im.size
    for x in range(0, w, 16):
        for xy in [(x, 0), (x, h - 1), (0, min(x, h - 1)), (w - 1, min(x, h - 1))]:
            if im.getpixel(xy)[3]:
                ImageDraw.floodfill(im, xy, (255, 255, 255, 0), thresh=150)
    im = im.crop(im.getchannel('A').getbbox())
    s = size / max(im.size)
    im = im.resize((round(im.width * s), round(im.height * s)), Image.LANCZOS)
    pad = 60
    a = Image.new('L', (im.width + pad * 2, im.height + pad * 2), 0)
    a.paste(im.getchannel('A'), (pad, pad))
    edge = a.filter(ImageFilter.GaussianBlur(9)).point(lambda v: 255 if v > 12 else 0).filter(ImageFilter.GaussianBlur(1.5))
    out = Image.new('RGBA', a.size, (120, 80, 20, 0))
    out.putalpha(edge.filter(ImageFilter.GaussianBlur(12)).point(lambda v: int(v * 0.35)))
    white = Image.new('RGBA', a.size, (255, 255, 255, 255))
    white.putalpha(edge)
    out.alpha_composite(white)
    out.alpha_composite(im, (pad, pad))
    return out


def thank_you(img, y, size, cx):
    """"Thank you" with the heart after it, centred on cx."""
    d = ImageDraw.Draw(img)
    f, text, h = r.font(size, 'Black'), 'Thank you', heart(round(size * 0.95))
    w = d.textlength(text, font=f) + size * 0.25 + h.width
    d.text((cx - w / 2, y), text, font=f, fill=PINK)
    img.alpha_composite(h, (round(cx + w / 2 - h.width), round(y + size * 0.2)))


def instagram():
    img = r.background(1080, 1350)
    d = ImageDraw.Draw(img)
    r.name(d, 70, 60, cx=540)
    r.card(img, (60, 180, 1020, 760), 56)
    r.runs(d, [(NUMBER + ' downloads', GREEN)], r.font(106, 'Black'), 228, cx=540)
    r.lines(d, [[('of the little coloring app', INK)], [('I made for my two kids.', INK)]], 60, 392, cx=540)
    thank_you(img, 574, 108, 540)
    art = monster(540)
    img.alpha_composite(art, ((1080 - art.width) // 2, 1350 - art.height + 20))
    p = OUT / 'thanks-50-1080x1350.png'
    img.convert('RGB').save(p, optimize=True)
    print(p)


def x_post():
    img = r.background(1600, 900)
    d = ImageDraw.Draw(img)
    r.name(d, 64, 60, x=80)
    r.card(img, (70, 190, 1010, 800), 56)
    r.runs(d, [(NUMBER + ' downloads', GREEN)], r.font(106, 'Black'), 250, cx=540)
    r.lines(d, [[('of the little coloring app', INK)], [('I made for my two kids.', INK)]], 60, 418, cx=540)
    thank_you(img, 610, 108, 540)
    art = monster(500)
    img.alpha_composite(art, (1600 - art.width + 10, 230))
    p = OUT / 'thanks-50-x-1600x900.png'
    img.convert('RGB').save(p, optimize=True)
    print(p)


def clip():
    CLIP.mkdir(parents=True, exist_ok=True)
    bg = r.background(W, H)
    x, y, w, h = FRAME
    r.card(bg, (x - 8, y - 8, x + w + 8, y + h + 8), 56)
    r.name(ImageDraw.Draw(bg), 1490, 84, cx=W / 2)
    bg.convert('RGB').save(CLIP / 'background.png')
    m = Image.new('L', (W, H), 0)
    ImageDraw.Draw(m).rounded_rectangle([x + 1, y + 1, x + w - 3, y + h - 3], 48, fill=255)
    m.convert('RGB').save(CLIP / 'mask.png')
    shots = []
    for i, (text, a, b) in enumerate(SHOTS):
        img = Image.new('RGBA', (W, H), (0, 0, 0, 0))
        r.lines(ImageDraw.Draw(img), text, 90, 380, cx=W / 2)
        p = CLIP / f'caption-{i}.png'
        img.save(p)
        shots.append({'from': a, 'to': b, 'caption': str(p), 'crop': CROP, 'zoom': [1, 1.03]})
    end = r.background(W, H)
    d = ImageDraw.Draw(end)
    art = monster(560)
    end.alpha_composite(art, ((W - art.width) // 2, 300))
    thank_you(end, 960, 136, W / 2)
    r.runs(d, [('for giving it a chance', INK)], r.font(60, 'Heavy'), 1130, cx=W / 2)
    r.name(d, 1300, 84, cx=W / 2)
    r.runs(d, [('No ads. No subscriptions. Ages 2 to 5.', SOFT)], r.font(42, 'Bold'), 1420, cx=W / 2)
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
