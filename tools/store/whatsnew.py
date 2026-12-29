"""The 1.1.1 update's social graphics (docs/MARKETING.md "Release week"): a "What's new" carousel (5 slides,
1080 x 1350), the same slides as Instagram Story frames (1080 x 1920), and the X announcement image (1600 x 900).
Same look as tools/store/instagram.py (the sunny meadow yellow, rainbow name, white-edged screens). No price or date,
so they stay true. Screens are store-capture screenshots of the iPad 13" simulator (landscape 2752 x 2064) in
store/social/whatsnew/src: home, draw, words, trace.
Usage: python3 tools/store/whatsnew.py <repo root> <out dir>"""
import sys
from pathlib import Path

from PIL import Image, ImageDraw, ImageFilter, ImageFont

R = Path(sys.argv[1])
OUT = Path(sys.argv[2])
SRC = R / 'store/social/whatsnew/src'
INK = '#2A2733'
SOFT = '#6E6152'
FONT = '/System/Library/Fonts/SFNSRounded.ttf'
RED, ORANGE, GOLD, GREEN, BLUE, PURPLE, PINK = '#E8453C', '#FF8A1F', '#F5B82E', '#3DBE6B', '#3A7BEB', '#8A5CE6', '#FF3D8B'
RAINBOW = [RED, ORANGE, GOLD, GREEN, BLUE, PURPLE, PINK]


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


def screen(name, max_w, max_h, tilt=0):
    """A screenshot with rounded corners, a white edge and a soft shadow, fitted to the box (optionally tilted)."""
    im = Image.open(SRC / f'{name}.png').convert('RGBA')
    s = min(max_w / im.width, max_h / im.height)
    im = im.resize((round(im.width * s), round(im.height * s)), Image.LANCZOS)
    mask = Image.new('L', im.size, 0)
    ImageDraw.Draw(mask).rounded_rectangle([0, 0, im.width - 1, im.height - 1], radius=max(18, im.width // 28), fill=255)
    im.putalpha(mask)
    out = framed(im, 14)
    return out.rotate(tilt, resample=Image.BICUBIC, expand=True) if tilt else out


class Canvas:
    def __init__(self, w, h, n=0, story=False):
        self.W, self.H, self.n, self.story = w, h, n, story
        self.bg = Image.new('RGBA', (w, h), (0, 0, 0, 0)) if story else background(w, h)
        self.d = ImageDraw.Draw(self.bg)

    def text(self, segs, f, y, x=None):
        ws = [self.d.textlength(t, font=f) for t, _ in segs]
        x = (self.W - sum(ws)) / 2 if x is None else x
        for (t, c), w in zip(segs, ws):
            self.d.text((x, y), t, font=f, fill=c)
            x += w

    def rainbow_name(self, y, size, x=None):
        f = font(size, 'Black')
        text = 'Little Color World'
        x = (self.W - self.d.textlength(text, font=f)) / 2 if x is None else x
        i = 0
        for ch in text:
            if ch != ' ':
                self.d.text((x, y), ch, font=f, fill='#FFFFFF', stroke_width=max(4, size // 9), stroke_fill='#FFFFFF')
                self.d.text((x, y), ch, font=f, fill=RAINBOW[i % len(RAINBOW)])
                i += 1
            x += self.d.textlength(ch, font=f)

    def badge(self, text, y, x=None, colour=PINK, size=40):
        """A rounded "New" pill."""
        f = font(size, 'Black')
        w = self.d.textlength(text, font=f) + size * 1.4
        h = size * 1.7
        x = (self.W - w) / 2 if x is None else x
        self.d.rounded_rectangle([x, y, x + w, y + h], radius=h / 2, fill=colour)
        self.d.text((x + size * 0.7, y + size * 0.3), text, font=f, fill='#FFFFFF')
        return round(y + h)

    def headline(self, lines, y, size=92, x=None):
        f = font(size, 'Black')
        for segs in lines:
            self.text(segs, f, y, x)
            y += round(size * 1.12)
        return y

    def place(self, art, top, bottom, x=None):
        self.bg.alpha_composite(art, (round((self.W - art.width) // 2 if x is None else x), round(top + (bottom - top - art.height) // 2)))

    def dots(self, last=False):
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
            p = OUT / f'whatsnew-story-{name}-1080x1920.png'
            full.convert('RGB').save(p, optimize=True)
        else:
            p = OUT / f'whatsnew-{self.n}-{name}-{self.W}x{self.H}.png'
            self.bg.convert('RGB').save(p, optimize=True)
        print(p)


def feature(n, story, name, badge_text, lines, subs, shot):
    s = Canvas(1080, 1350, n, story)
    s.rainbow_name(70, 46)
    y = s.badge(badge_text, 150)
    y = s.headline(lines, y + 26)
    for i, t in enumerate(subs):
        s.text([(t, SOFT)], font(34, 'Bold'), y + 6 + i * 46)
    s.place(screen(shot, 980, 690), y + 40 + len(subs) * 46, 1250)
    s.dots()
    s.save(name)


def carousel(story=False):
    s = Canvas(1080, 1350, 1, story)
    s.rainbow_name(80, 60)
    y = s.badge('New update', 190, colour=PINK, size=44)
    y = s.headline([[('My kids ', INK), ('asked', PINK), (',', INK)], [('so I built it', INK)]], y + 30, 96)
    s.text([('Three new things to make and play', SOFT)], font(38, 'Bold'), y + 10)
    # The three new screens fanned out, the drawing in front.
    back1, back2, front = screen('words', 470, 352, tilt=7), screen('trace', 470, 352, tilt=-7), screen('draw', 600, 450)
    base = round(y + 80)
    s.bg.alpha_composite(back2, (40, base))
    s.bg.alpha_composite(back1, (s.W - back1.width - 40, base))
    s.bg.alpha_composite(front, ((s.W - front.width) // 2, base + 150))
    s.dots()
    s.save('new')

    feature(2, story, 'draw', 'New: Free Drawing', [[('Draw ', INK), ('anything', ORANGE), (',', INK)], [('then ', INK), ('color it', GREEN)]],
            ['Lines and shapes, tap the tick,', 'and it becomes a page to color'], 'draw')
    feature(3, story, 'words', 'New: Word Search', [[('Word Search', PINK)], [('with pictures', INK)]],
            ['Find the words and each picture', 'fills with color. No timer, no wrong answers'], 'words')
    feature(4, story, 'trace', 'New in Trace', [[('Trace it, and it', INK)], [('colors itself', BLUE)]],
            ['Follow the dots round the outline', 'for a colorful surprise at the end'], 'trace')

    s = Canvas(1080, 1350, 5, story)
    s.rainbow_name(80, 48)
    y = s.headline([[('Now ', INK), ('10 activities', PURPLE)], [('in one app', INK)]], 170)
    s.place(screen('home', 760, 480), y + 5, y + 500)
    f = font(40, 'Heavy')
    ty = y + 525
    for t in ['No ads, ever', 'No in-app purchases', 'Works fully offline']:
        w = s.d.textlength(t, font=f) + 124
        x = (s.W - w) / 2
        s.d.rounded_rectangle([x, ty, x + w, ty + 70], radius=35, fill='#FFFFFF', outline='#F1D9A0', width=3)
        kx, ky = x + 46, ty + 35
        s.d.line([(kx - 14, ky + 2), (kx - 3, ky + 12), (kx + 16, ky - 10)], fill=GREEN, width=7, joint='curve')
        s.d.text((x + 82, ty + 12), t, font=f, fill=INK)
        ty += 84
    s.text([('Search ', INK), ('Little Color World', PURPLE)], font(44, 'Black'), ty + 14)
    s.dots(last=True)
    s.save('ten')


def x_image():
    s = Canvas(1600, 900)
    s.rainbow_name(70, 64, x=80)
    y = s.badge('New update', 180, x=80, colour=PINK, size=40)
    y = s.headline([[('Draw it,', INK)], [('then ', INK), ('color it', GREEN)]], y + 30, 92, x=80)
    f = font(38, 'Bold')
    for i, t in enumerate(['+ Word Search with pictures', '+ Trace that colors itself', 'Now 10 activities · no ads, ever']):
        s.text([(t, SOFT if i < 2 else PURPLE)], f, y + 20 + i * 56, x=84)
    back1, back2, front = screen('words', 520, 390, tilt=8), screen('trace', 520, 390, tilt=-6), screen('draw', 640, 480)
    s.bg.alpha_composite(back1, (1600 - back1.width - 40, 40))
    s.bg.alpha_composite(back2, (700, 380))
    s.bg.alpha_composite(front, (860, 220))
    s.save('x')


carousel()
carousel(story=True)
x_image()
