"""Instagram: the "Why I built Little Color World" carousel (5 slides, 1080 x 1350) and three highlight covers
(1080 x 1920, art in the centre circle Instagram shows), on the sunny meadow yellow with pictures and screens from the
App Store screenshots (docs/ASO.md "Instagram"). No price or date, so they stay true.
Usage: python3 tools/store/instagram.py <repo root> <out dir>"""
import sys
from pathlib import Path

from PIL import Image, ImageDraw, ImageFilter, ImageFont

R = Path(sys.argv[1])
OUT = Path(sys.argv[2])
INK = '#2A2733'
SOFT = '#6E6152'
FONT = '/System/Library/Fonts/SFNSRounded.ttf'
RED, ORANGE, GOLD, GREEN, BLUE, PURPLE, PINK = '#E8453C', '#FF8A1F', '#F5B82E', '#3DBE6B', '#3A7BEB', '#8A5CE6', '#FF3D8B'
RAINBOW = [RED, ORANGE, GOLD, GREEN, BLUE, PURPLE, PINK]
SHOTS = R / 'store/ios/ipad-13'
UNICORN = ('02-for-parents.png', (583, 756, 1798, 1984))
DINO = ('03-tap-to-color.png', (608, 769, 1786, 1984))
SCREEN_BOX = (300, 494, 2440, 2050)


def font(size, weight):
    f = ImageFont.truetype(FONT, size)
    f.set_variation_by_name(weight)
    return f


def background(w, h, top=(255, 226, 140), bottom=(255, 246, 220)):
    bg = Image.new('RGB', (w, h))
    d = ImageDraw.Draw(bg)
    for y in range(h):
        t = y / (h - 1)
        d.line([(0, y), (w, y)], fill=tuple(round(a + (b - a) * t) for a, b in zip(top, bottom)))
    return bg.convert('RGBA')


def framed(im, pad):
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


def sticker(pic, max_w, max_h, pad=28):
    name, box = pic
    im = Image.open(SHOTS / name).convert('RGBA').crop(box)
    w, h = im.size
    for xy in [(0, 0), (w - 1, 0), (0, h - 1), (w - 1, h - 1)]:
        ImageDraw.floodfill(im, xy, (255, 255, 255, 0), thresh=60)
    im.putalpha(im.getchannel('A').point(lambda a: 255 if a > 0 else 0))
    im = im.crop(im.getchannel('A').getbbox())
    s = min(max_w / im.width, max_h / im.height)
    im = im.resize((round(im.width * s), round(im.height * s)), Image.LANCZOS)
    return framed(im, pad)


def screen(name, max_w, max_h):
    im = Image.open(SHOTS / name).convert('RGBA').crop(SCREEN_BOX)
    s = min(max_w / im.width, max_h / im.height)
    im = im.resize((round(im.width * s), round(im.height * s)), Image.LANCZOS)
    mask = Image.new('L', im.size, 0)
    ImageDraw.Draw(mask).rounded_rectangle([0, 0, im.width - 1, im.height - 1], radius=36, fill=255)
    im.putalpha(mask)
    return framed(im, 16)


class Slide:
    W, H = 1080, 1350

    def __init__(self, n, story=False):
        # story: the same slide for an Instagram Story (1080 x 1920): drawn on a clear layer, without the carousel
        # dots and swipe hint, then centred on a full-height background in save().
        self.n, self.story = n, story
        self.bg = Image.new('RGBA', (self.W, self.H), (0, 0, 0, 0)) if story else background(self.W, self.H)
        self.d = ImageDraw.Draw(self.bg)

    def centred(self, segs, f, y):
        ws = [self.d.textlength(t, font=f) for t, _ in segs]
        x = (self.W - sum(ws)) / 2
        for (t, c), w in zip(segs, ws):
            self.d.text((x, y), t, font=f, fill=c)
            x += w

    def rainbow_name(self, y, size):
        f = font(size, 'Black')
        text = 'Little Color World'
        x = (self.W - self.d.textlength(text, font=f)) / 2
        i = 0
        for ch in text:
            if ch != ' ':
                self.d.text((x, y), ch, font=f, fill='#FFFFFF', stroke_width=max(4, size // 9), stroke_fill='#FFFFFF')
                self.d.text((x, y), ch, font=f, fill=RAINBOW[i % len(RAINBOW)])
                i += 1
            x += self.d.textlength(ch, font=f)

    def headline(self, lines, y, size=96):
        f = font(size, 'Black')
        for segs in lines:
            self.centred(segs, f, y)
            y += round(size * 1.12)
        return y

    def place(self, art, top, bottom):
        self.bg.alpha_composite(art, ((self.W - art.width) // 2, top + (bottom - top - art.height) // 2))

    def footer(self, last=False):
        # Slide dots, so it reads as a carousel, and a swipe hint on all but the last.
        if self.story:
            return
        y = self.H - 70
        r, gap = 9, 30
        x0 = self.W / 2 - gap * 2
        for i in range(5):
            cx = x0 + i * gap
            self.d.ellipse([cx - r, y - r, cx + r, y + r], fill=INK if i == self.n - 1 else '#E9CF8E')
        if not last:
            f = font(34, 'Heavy')
            t = 'Swipe →'
            self.d.text((self.W - 60 - self.d.textlength(t, font=f), y - 22), t, font=f, fill=PURPLE)

    def save(self, name):
        OUT.mkdir(parents=True, exist_ok=True)
        if self.story:
            full = background(self.W, 1920)
            full.alpha_composite(self.bg, (0, (1920 - self.H) // 2))
            p = OUT / f"{name.replace('carousel-', 'story-')}-1080x1920.png"
            full.convert('RGB').save(p, optimize=True)
        else:
            p = OUT / f'{name}-1080x1350.png'
            self.bg.convert('RGB').save(p, optimize=True)
        print(p)


def slides(story=False, _cls=Slide):
    Slide = lambda n: _cls(n, story)  # noqa: E731
    s = Slide(1)
    s.rainbow_name(80, 60)
    y = s.headline([[("I couldn't find a", INK)], [('coloring app for my', INK)], [('kids ', INK), ('without ads', GREEN), ('.', INK)]], 190, 84)
    s.centred([('So I made one.', PURPLE)], font(84, 'Black'), y + 20)
    # The dino and the unicorn side by side, bottoms level.
    dino, uni = sticker(DINO, 430, 520), sticker(UNICORN, 470, 520)
    base = 1235
    gap = (s.W - dino.width - uni.width) // 3
    s.bg.alpha_composite(dino, (gap, base - dino.height))
    s.bg.alpha_composite(uni, (gap * 2 + dino.width, base - uni.height))
    s.footer()
    s.save('carousel-1-why')

    s = Slide(2)
    s.rainbow_name(80, 48)
    y = s.headline([[('8 activities', PURPLE)], [('in one app', INK)]], 170)
    s.centred([('Color · Color by number · Magic reveal · Dot to dot', SOFT)], font(32, 'Bold'), y + 10)
    s.centred([('Shadow match · Puzzles · Memory pairs · Trace', SOFT)], font(32, 'Bold'), y + 56)
    s.place(screen('01-eight-activities.png', 960, 700), y + 120, 1230)
    s.footer()
    s.save('carousel-2-activities')

    s = Slide(3)
    s.rainbow_name(80, 48)
    y = s.headline([[('600+ pictures', ORANGE)], [('to color', INK)]], 170)
    s.centred([('18 themes, all included, new ones added free', SOFT)], font(34, 'Bold'), y + 10)
    s.place(screen('04-library.png', 960, 700), y + 90, 1230)
    s.footer()
    s.save('carousel-3-pictures')

    s = Slide(4)
    s.rainbow_name(80, 48)
    y = s.headline([[('No ', INK), ('wrong', BLUE)], [('answers', BLUE)]], 170)
    s.centred([('Tap and it fills. No timers, no scores,', SOFT)], font(36, 'Bold'), y + 10)
    s.centred([('no reading needed. Just confetti.', SOFT)], font(36, 'Bold'), y + 58)
    s.place(sticker(DINO, 760, 720), y + 120, 1230)
    s.footer()
    s.save('carousel-4-no-wrong')

    s = Slide(5)
    s.rainbow_name(80, 48)
    y = s.headline([[('Made for ', INK), ('peace', PINK)], [('of mind', PINK)]], 170)
    f = font(52, 'Heavy')
    items = ['No ads, ever', 'No in-app purchases', 'No accounts or tracking', 'Works fully offline', 'For ages 2 to 5']
    ty = y + 60
    for t in items:
        w = s.d.textlength(t, font=f) + 150
        x = (s.W - w) / 2
        s.d.rounded_rectangle([x, ty, x + w, ty + 92], radius=46, fill='#FFFFFF', outline='#F1D9A0', width=3)
        kx, ky = x + 56, ty + 46
        s.d.line([(kx - 18, ky + 2), (kx - 4, ky + 16), (kx + 20, ky - 14)], fill=GREEN, width=9, joint='curve')
        s.d.text((x + 100, ty + 16), t, font=f, fill=INK)
        ty += 116
    s.centred([('Search ', INK), ('Little Color World', PURPLE)], font(52, 'Black'), ty + 40)
    s.centred([('on the App Store · iPhone + iPad', SOFT)], font(36, 'Bold'), ty + 112)
    s.footer(last=True)
    s.save('carousel-5-peace')


def highlight(name, label, top, bottom, art):
    """A highlight cover: a pastel field, a white disc in the centre with the art, the label under the disc (inside the
    circle Instagram crops to: the centre 1080 x 1080)."""
    W, H = 1080, 1920
    bg = background(W, H, top, bottom)
    d = ImageDraw.Draw(bg)
    cx, cy, r = W // 2, H // 2, 400
    d.ellipse([cx - r, cy - r, cx + r, cy + r], fill='#FFFFFF')
    a = art(560, 470)
    bg.alpha_composite(a, (cx - a.width // 2, cy - 60 - a.height // 2))
    f = font(84, 'Black')
    d.text((cx - d.textlength(label, font=f) / 2, cy + 200), label, font=f, fill=INK)
    p = OUT / f'highlight-{name}-1080x1920.png'
    bg.convert('RGB').save(p, optimize=True)
    print(p)


def parents_art(max_w, max_h):
    """A pink heart with a white tick, for "For parents" (the classic heart curve, so its sides are round)."""
    import math
    s = min(max_w, max_h)
    im = Image.new('RGBA', (s, s), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    pts = []
    for i in range(360):
        t = math.radians(i)
        x = 16 * math.sin(t) ** 3
        y = 13 * math.cos(t) - 5 * math.cos(2 * t) - 2 * math.cos(3 * t) - math.cos(4 * t)
        pts.append((s / 2 + x * s / 36, s * 0.46 - y * s / 36))
    d.polygon(pts, fill=PINK)
    d.line([(s * 0.34, s * 0.45), (s * 0.46, s * 0.57), (s * 0.67, s * 0.34)], fill='#FFFFFF', width=round(s * 0.07), joint='curve')
    return im


slides()
slides(story=True)
highlight('activities', 'Activities', (255, 214, 232), (255, 240, 246), lambda w, h: screen('01-eight-activities.png', w, h))
highlight('pictures', 'Pictures', (214, 236, 255), (240, 248, 255), lambda w, h: sticker(UNICORN, w, h))
highlight('parents', 'For parents', (214, 245, 228), (240, 252, 245), parents_art)
