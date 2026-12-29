"""App Store screenshots: a headline over the real app screen in a device frame. iPad 13" (2752 x 2064, landscape) by
default; with --phone, iPhone 6.9" (2868 x 1320, landscape) from iPhone 17 Pro Max screenshots (docs/IPHONE.md).

Usage: python3 compose.py <raw dir> <out dir> [language] [--phone]
`language` is an App Store code from tools/store/listings.py (en-GB, es-MX, de-DE, fr-FR, pt-BR, ja, ko, zh-Hant);
leave it out for English (U.S.). The raw screenshots must come from the app running in that language.
Shots whose raw screenshot is not in <raw dir> are skipped, so one or two can be redone without the others.
"""
import glob
import re
import sys
import unicodedata
from pathlib import Path

from PIL import Image, ImageDraw, ImageFilter, ImageFont

# Sizes for each device: canvas, headline, line under it, badges, and the framed screen.
LAYOUTS = {
    'ipad': {'W': 2752, 'H': 2064, 'head': 150, 'head_y': 96, 'line_y': 330, 'line': 76, 'badge_y': 296, 'badge': 1.0,
             'dev_w': 2240, 'dev_y': 450, 'bezel': 44, 'r_out': 120, 'r_in': 76},
    'phone': {'W': 2868, 'H': 1320, 'head': 104, 'head_y': 34, 'line_y': 196, 'line': 54, 'badge_y': 158, 'badge': 0.72,
              'dev_w': 2134, 'dev_y': 262, 'bezel': 28, 'r_out': 130, 'r_in': 104},
}
LAYOUT = LAYOUTS['ipad']
W, H = LAYOUT['W'], LAYOUT['H']
INK = '#2A2733'
SOFT = '#6E6152'
FONT = '/System/Library/Fonts/SFNSRounded.ttf'
RED, ORANGE, GREEN, BLUE, PURPLE, PINK = '#E8453C', '#FF8A1F', '#3DBE6B', '#3A7BEB', '#8A5CE6', '#FF3D8B'

# (file, raw screenshot, headline segments, subline). A segment is (text, colour).
SHOTS = [
    # 1.1.1 (2026-12-29): ten activities with Free Drawing and Word Search.
    ('01-ten-activities', 'home', [('10 activities', PURPLE), (' in one app', INK)], '600+ pictures to color, draw, trace and play'),
    ('02-for-parents', 'unicorn', [('Made for ', INK), ('ages 2 to 5', PURPLE)], None),
    ('03-tap-to-color', 'color', [('Tap to ', INK), ('color!', GREEN)], 'Hundreds of happy pictures for little hands'),
    ('04-library', 'themes', [('600+ pictures', ORANGE), (' to color', INK)], '18 themes, all included, and new pictures added free'),
    ('05-color-by-number', 'number', [('Color ', INK), ('by number', BLUE)], 'Matching paints glow, so no reading is needed'),
    ('06-magic-reveal', 'reveal', [('Magic ', PURPLE), ('reveal', INK)], 'Rub to uncover a hidden picture'),
    ('07-dot-to-dot', 'dots', [('Dot', ORANGE), (' to ', INK), ('dot', ORANGE)], 'Join 1, 2, 3 to make a picture'),
    ('08-puzzles', 'puzzle', [('Picture ', INK), ('puzzles', RED)], 'Big pieces that snap into place'),
    ('09-memory', 'pairs', [('Memory', PINK), (' & matching', INK)], 'Memory pairs and shadow match games'),
    ('10-trace', 'trace', [('Trace', BLUE), (', then color', INK)], 'Follow the dots, and the picture colors itself'),
    ('11-draw', 'draw', [('Draw it, ', INK), ('then color it!', GREEN)], 'Lines and shapes become a page to color'),
    ('12-word-search', 'words', [('Word search', PINK), (' with pictures', INK)], 'Find the words and watch each picture fill with color'),
]
BADGES = ['No ads', 'No in-app purchases', 'No tracking', 'Works offline', '8 languages']


def _system_font(name: str) -> str:
    """A file in /System/Library/Fonts by its NFC name (the Japanese file names are stored decomposed)."""
    for p in glob.glob('/System/Library/Fonts/*'):
        if unicodedata.normalize('NFC', Path(p).name) == name:
            return p
    raise FileNotFoundError(name)


# SF Rounded has no Japanese, Korean or Chinese, so those use the system's own bold fonts: (file, face index) for the
# headline weight and the subline weight.
CJK_FONTS = {
    'ja': (('ヒラギノ角ゴシック W8.ttc', 0), ('ヒラギノ角ゴシック W6.ttc', 0)),
    'ko': (('AppleSDGothicNeo.ttc', 16), ('AppleSDGothicNeo.ttc', 6)),
    'zh-Hant': (('Hiragino Sans GB.ttc', 2), ('Hiragino Sans GB.ttc', 2)),
}
LANG = 'en-US'


def font(size: int, weight: str) -> ImageFont.FreeTypeFont:
    if LANG in CJK_FONTS:
        heavy, bold = CJK_FONTS[LANG]
        name, index = heavy if weight in ('Black', 'Heavy') else bold
        return ImageFont.truetype(_system_font(name), size, index=index)
    f = ImageFont.truetype(FONT, size)
    f.set_variation_by_name(weight)
    return f


def fitted(d: ImageDraw.ImageDraw, text: str, size: int, weight: str, max_w: float) -> ImageFont.FreeTypeFont:
    """The font at `size`, made smaller until `text` fits in `max_w` (long German and French headlines)."""
    while size > 40:
        f = font(size, weight)
        if d.textlength(text, font=f) <= max_w:
            return f
        size -= 4
    return font(size, weight)


def segments(headline: str, accent: str) -> list:
    """'Tap to *colour!*' → [('Tap to ', INK), ('colour!', accent)] (tools/store/listings.py marks accents with stars)."""
    parts = headline.split('*')
    return [(t, accent if i % 2 else INK) for i, t in enumerate(parts) if t]


def shots_for(lang: str) -> tuple[list, list]:
    """The shots and badges in `lang`: English (U.S.) from SHOTS, others from tools/store/listings.py."""
    if lang == 'en-US':
        return SHOTS, BADGES
    sys.path.insert(0, str(Path(__file__).parent))
    from listings import L  # noqa: E402

    d = next(x for x in L.values() if x['code'] == lang)
    out = []
    for (name, src, segs, line), (head, sub) in zip(SHOTS, d['shots']):
        accent = next(c for _, c in segs if c != INK)
        out.append((name, src, segments(head, accent), None if line is None else sub))
    # Badges are split at " · " (or Japanese "・").
    return out, [b.strip() for b in re.split(r' · |・', next(sub for (_, _, _, line), (_, sub) in zip(SHOTS, d['shots']) if line is None))]


def background() -> Image.Image:
    """Warm sunny gradient, like the app's Sunny Meadow sky."""
    top, bottom = (255, 226, 140), (255, 246, 220)
    bg = Image.new('RGB', (W, H))
    d = ImageDraw.Draw(bg)
    for y in range(H):
        t = y / (H - 1)
        d.line([(0, y), (W, y)], fill=tuple(round(a + (b - a) * t) for a, b in zip(top, bottom)))
    return bg


def centered_segments(d: ImageDraw.ImageDraw, segs, f, y: int) -> None:
    widths = [d.textlength(t, font=f) for t, _ in segs]
    x = (W - sum(widths)) / 2
    for (t, c), w in zip(segs, widths):
        d.text((x, y), t, font=f, fill=c)
        x += w


def device(screen: Image.Image, width: int) -> Image.Image:
    """The screenshot in a dark device frame with rounded corners."""
    bezel, r_out, r_in = LAYOUT['bezel'], LAYOUT['r_out'], LAYOUT['r_in']
    sw, sh = width - 2 * bezel, round((width - 2 * bezel) * screen.height / screen.width)
    frame = Image.new('RGBA', (width, sh + 2 * bezel), (0, 0, 0, 0))
    m = Image.new('L', frame.size, 0)
    ImageDraw.Draw(m).rounded_rectangle([0, 0, frame.width - 1, frame.height - 1], r_out, fill=255)
    frame.paste(Image.new('RGBA', frame.size, INK), (0, 0), m)
    s = screen.convert('RGB').resize((sw, sh), Image.LANCZOS)
    sm = Image.new('L', (sw, sh), 0)
    ImageDraw.Draw(sm).rounded_rectangle([0, 0, sw - 1, sh - 1], r_in, fill=255)
    frame.paste(s, (bezel, bezel), sm)
    return frame


def badges(d: ImageDraw.ImageDraw, y: int, items: list) -> None:
    k = LAYOUT['badge']
    pad_x, h, gap = 48 * k, 112 * k, 28 * k
    size = round(64 * k)
    while True:
        f = font(size, 'Heavy')
        widths = [d.textlength(b, font=f) + 2 * pad_x + 70 * k for b in items]
        if sum(widths) + gap * (len(items) - 1) <= W - 120 or size <= 24:
            break
        size -= 2
    x = (W - sum(widths) - gap * (len(BADGES) - 1)) / 2
    for b, w in zip(items, widths):
        d.rounded_rectangle([x, y, x + w, y + h], h / 2, fill='#FFFFFF', outline='#E5CF9C', width=4)
        # A green tick before each promise.
        cx, cy = x + pad_x + 22 * k, y + h / 2
        d.line([(cx - 20 * k, cy + 2 * k), (cx - 4 * k, cy + 18 * k), (cx + 24 * k, cy - 16 * k)], fill=GREEN, width=round(12 * k), joint='curve')
        d.text((x + pad_x + 70 * k, y + h / 2), b, font=f, fill=INK, anchor='lm')
        x += w + gap


def compose(raw: Path, out: Path) -> None:
    out.mkdir(parents=True, exist_ok=True)
    shots, badge_items = shots_for(LANG)
    for name, src, segs, line in shots:
        if not (raw / f'{src}.png').exists():
            print(f'{name}: skipped (no {src}.png)')
            continue
        img = background()
        d = ImageDraw.Draw(img)
        L = LAYOUT
        head = fitted(d, ''.join(t for t, _ in segs), L['head'], 'Black', W - 200)
        centered_segments(d, segs, head, L['head_y'] + (L['head'] - head.size) // 2)
        if line:
            d.text((W / 2, L['line_y']), line, font=fitted(d, line, L['line'], 'Bold', W - 200), fill=SOFT, anchor='mm')
        else:
            badges(d, L['badge_y'], badge_items)
        dev = device(Image.open(raw / f'{src}.png'), L['dev_w'])
        x, y = (W - dev.width) // 2, L['dev_y']
        shadow = Image.new('RGBA', img.size, (0, 0, 0, 0))
        sd = ImageDraw.Draw(shadow)
        sd.rounded_rectangle([x + 10, y + 30, x + dev.width - 10, y + dev.height + 30], LAYOUT['r_out'], fill=(90, 60, 0, 70))
        img.paste(shadow.filter(ImageFilter.GaussianBlur(40)), (0, 0), shadow.filter(ImageFilter.GaussianBlur(40)))
        img.paste(dev, (x, y), dev)
        assert img.size == (W, H) and img.mode == 'RGB'
        img.save(out / f'{name}.png', optimize=True)
        print(name)


if __name__ == '__main__':
    args = [a for a in sys.argv[1:] if a != '--phone']
    if '--phone' in sys.argv:
        LAYOUT = LAYOUTS['phone']
        W, H = LAYOUT['W'], LAYOUT['H']
    if len(args) > 2:
        LANG = args[2]
    compose(Path(args[0]), Path(args[1]))
