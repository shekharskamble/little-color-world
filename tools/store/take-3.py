"""App preview video 3 (docs/ASO.md "App preview videos"): Picture Puzzle, Memory Pairs, Shadow Match, then a slow look
through the themes for "Pay once, everything included".

Pieces, cards and shadows are dealt at random, so this plays the games the way a child would, reading the screen:
it takes a screenshot, works out the next move (which piece goes where, which cards it has seen, which picture fits
which shadow) and sends the tap or drag with the tap tool. Same set-up as take-1.sh (iPad 9th generation simulator,
Release build, SIM_SCREEN); needs numpy, Pillow and scipy.

Usage: SIM_UDID=<simulator> TAP=/tmp/tap python3 take-3.py
"""
from __future__ import annotations

import itertools
import os
import subprocess
import tempfile
import time

import numpy as np
from PIL import Image
from scipy import ndimage

D = os.environ['SIM_UDID']
TAP = os.environ.get('TAP', '/tmp/tap')
ENV = {**os.environ, 'SIM_SCREEN': os.environ.get('SIM_SCREEN', '564,136,688,516'), 'SIM_DEVICE': '2160,1620'}
SHOT = os.path.join(tempfile.gettempdir(), 'lcw-take3.png')


def tap(*args) -> None:
    subprocess.run([TAP, *[str(round(a)) if isinstance(a, float) else str(a) for a in args]], env=ENV, check=True)


def front() -> None:
    subprocess.run(['osascript', '-e', 'tell application "Simulator" to activate'], check=True)
    time.sleep(0.6)
    tap('tap', 1080, 30)
    time.sleep(0.3)


def go(route: str, wait: float) -> None:
    subprocess.run(['xcrun', 'simctl', 'openurl', D, f'littlecolorworld:///{route}'], check=True)
    time.sleep(wait)
    front()


def screen() -> np.ndarray:
    """The device screen, landscape (2160 x 1620), as RGB ints."""
    subprocess.run(['xcrun', 'simctl', 'io', D, 'screenshot', SHOT], check=True, capture_output=True)
    return np.asarray(Image.open(SHOT).convert('RGB').rotate(90, expand=True)).astype(int)


def small(a: np.ndarray, w: int = 48, h: int = 36) -> np.ndarray:
    g = np.asarray(Image.fromarray(a.astype(np.uint8)).convert('L').resize((w, h), Image.BILINEAR)).astype(float)
    return (g - g.mean()) / (g.std() + 1e-6)


def crop(a: np.ndarray, cx: float, cy: float, w: float, h: float) -> np.ndarray:
    return a[int(cy - h / 2):int(cy + h / 2), int(cx - w / 2):int(cx + w / 2)]


# Picture Puzzle -----------------------------------------------------------------------------------------------------
# The 4-piece board (2 x 2) on the left, its faint picture showing where each piece goes; loose pieces to its right.
BOARD = (110, 596, 1050, 1302)


def board_cells() -> list[tuple[float, float]]:
    x0, y0, x1, y1 = BOARD
    w, h = (x1 - x0) / 2, (y1 - y0) / 2
    return [(x0 + w * (c + 0.5), y0 + h * (r + 0.5)) for r in range(2) for c in range(2)]


def loose_pieces(a: np.ndarray) -> list[tuple[float, float]]:
    """Centres of the pieces right of the board: big solid blocks (the pieces' pictures fill their whole cell)."""
    m = (a[:, :, :3] < 225).any(2)
    m[:, :BOARD[2] + 30] = False
    m[:300] = False
    m = ndimage.binary_opening(m, iterations=3)
    lab, n = ndimage.label(m)
    out = []
    for i, sl in enumerate(ndimage.find_objects(lab), 1):
        hgt, wid = sl[0].stop - sl[0].start, sl[1].stop - sl[1].start
        if 200 < hgt < 480 and 250 < wid < 620:  # one piece, not the tray around them all
            out.append(((sl[1].start + sl[1].stop) / 2, (sl[0].start + sl[0].stop) / 2))
    return out


def puzzle() -> None:
    go('puzzle/puzzle-animal-11', 2.2)
    time.sleep(1.0)
    cells = board_cells()
    w, h = (BOARD[2] - BOARD[0]) / 2 * 0.8, (BOARD[3] - BOARD[1]) / 2 * 0.8
    free = list(range(4))
    while free:
        a = screen()
        pieces = loose_pieces(a)
        if not pieces:
            break
        ghosts = {c: small(crop(a, *cells[c], w, h)) for c in free}
        # The piece and empty cell that look most alike (faint picture vs the piece's own colours).
        best = max(((p, c) for p in pieces for c in free), key=lambda pc: (small(crop(a, *pc[0], w, h)) * ghosts[pc[1]]).mean())
        (px, py), c = best
        tap('drag', 1100, px, py, *cells[c])
        free.remove(c)
        time.sleep(0.9)
    time.sleep(3.5)  # done: confetti


# Memory Pairs -------------------------------------------------------------------------------------------------------
CARDS = [(x, y) for y in (654, 1238) for x in (334, 839, 1341, 1847)]
CARD_W, CARD_H = 330, 400


def face(i: int) -> np.ndarray:
    time.sleep(0.55)  # the card's flip
    return small(crop(screen(), *CARDS[i], CARD_W, CARD_H), 32, 40)


def pairs() -> None:
    go('pairs', 2.2)
    time.sleep(0.8)
    seen: dict[int, np.ndarray] = {}
    done: set[int] = set()

    def same(x: np.ndarray, y: np.ndarray) -> bool:
        return (x * y).mean() > 0.85

    def partner(i: int) -> int | None:
        return next((j for j in seen if j != i and j not in done and same(seen[i], seen[j])), None)

    while len(done) < len(CARDS):
        # A pair already seen: turn both.
        known = next(((i, j) for i in seen for j in seen if i < j and i not in done and j not in done and same(seen[i], seen[j])), None)
        if known:
            for k in known:
                tap('tap', *CARDS[k])
                time.sleep(0.7)
            done.update(known)
            time.sleep(0.9)
            continue
        first = next(i for i in range(len(CARDS)) if i not in seen and i not in done)
        tap('tap', *CARDS[first])
        seen[first] = face(first)
        mate = partner(first)
        if mate is None:
            mate = next(i for i in range(len(CARDS)) if i not in seen and i not in done)
            time.sleep(0.2)
            tap('tap', *CARDS[mate])
            seen[mate] = face(mate)
        else:
            time.sleep(0.2)
            tap('tap', *CARDS[mate])
        if same(seen[first], seen[mate]):
            done.update((first, mate))
            time.sleep(1.0)
        else:
            time.sleep(1.5)  # a miss: the cards turn back
    time.sleep(3.5)  # confetti


# Shadow Match -------------------------------------------------------------------------------------------------------
SHADOWS = [(463, 632), (1089, 632), (1714, 632)]
PICTURES = [(463, 1257), (1089, 1257), (1714, 1257)]
BOX = 460


def shape(m: np.ndarray) -> np.ndarray:
    ys, xs = np.where(m)
    if len(xs) == 0:
        return np.zeros((48, 48), bool)
    sub = m[ys.min():ys.max() + 1, xs.min():xs.max() + 1]
    return np.asarray(Image.fromarray(sub.astype(np.uint8) * 255).resize((48, 48))) > 127


def shadow_match() -> None:
    go('shadow', 2.2)
    time.sleep(0.8)
    a = screen()
    lum = a.mean(2)
    shadows = [shape(crop(lum, x, y, BOX, BOX) < 110) for x, y in SHADOWS]
    pictures = []
    for x, y in PICTURES:
        m = crop(lum, x, y, BOX, BOX) < 235
        pictures.append(shape(ndimage.binary_fill_holes(m)))
    iou = lambda p, q: (p & q).sum() / max(1, (p | q).sum())
    order = max(itertools.permutations(range(3)), key=lambda perm: sum(iou(pictures[i], shadows[perm[i]]) for i in range(3)))
    for i, s in enumerate(order):
        tap('drag', 1100, *PICTURES[i], *SHADOWS[s])
        time.sleep(1.0)
    time.sleep(3.0)


# Pay once: a slow look through the themes ----------------------------------------------------------------------------
def themes() -> None:
    go('themes', 3.0)
    tap('drag', 2200, 1080, 1350, 1080, 650)
    time.sleep(0.8)
    tap('drag', 2200, 1080, 1350, 1080, 650)
    time.sleep(2.0)


if __name__ == '__main__':
    front()
    time.sleep(1.0)
    puzzle()
    pairs()
    shadow_match()
    themes()
