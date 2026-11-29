"""An original, bouncy marimba tune for the App Store preview video (docs/ASO.md), the playful twin of music.py.

Written from scratch here, so there is no licence to clear. Plain Python (no numpy): C major at 120 bpm, 15 bars of
2 s, a swung marimba melody over a plucked bass, offbeat chord blips, a soft kick and a light shaker. Bright but
still gentle: no loud drums, nothing harsh, for a toddler app.

Usage: python3 tools/store/bouncy.py <out.wav> [seconds]   (48 kHz, 16-bit stereo WAV)
"""
import math
import random
import struct
import sys
import wave
from array import array

from music import RATE, freq, reverb

EIGHTH = 60 / 120 / 2
SWING = 0.045  # offbeat eighths land a little late: the bounce

# Melody: eight eighth notes a bar. A note, '-' holds the one before, '.' is a rest.
MELODY = [
    ['C5', '.', 'E5', 'G5', '.', 'E5', 'G5', '.'],
    ['D5', '.', 'G5', 'B5', '.', 'A5', 'G5', '.'],
    ['A5', '.', 'G5', 'E5', '.', 'C5', 'E5', '.'],
    ['F5', '.', 'E5', 'D5', '-', '-', '.', '.'],
    ['C5', '.', 'E5', 'G5', '.', 'A5', 'C6', '.'],
    ['B5', '.', 'A5', 'G5', '.', 'D5', 'G5', '.'],
    ['A5', '.', 'C6', 'A5', '.', 'G5', 'E5', '.'],
    ['D5', '.', 'G5', '.', 'B5', '-', '.', '.'],
    ['A5', 'A5', '.', 'G5', 'A5', '.', 'C6', '.'],
    ['G5', '.', 'E5', '.', 'G5', 'E5', 'C5', '.'],
    ['A5', 'A5', '.', 'G5', 'A5', '.', 'C6', 'D6'],
    ['E6', '.', 'D6', 'C6', '.', 'B5', 'D6', '.'],
    ['C5', '.', 'E5', 'G5', '.', 'E5', 'G5', '.'],
    ['D5', '.', 'G5', 'B5', '.', 'A5', 'G5', '.'],
    ['C6', '-', '-', '-', '-', '-', '-', '-'],
]
# Each bar's chord: bass root, then the three chord tones for the offbeat blips. I-V-vi-IV, turning round to V.
CHORDS = [
    ('C3', 'E4', 'G4', 'C5'), ('G2', 'D4', 'G4', 'B4'), ('A2', 'C4', 'E4', 'A4'), ('F2', 'C4', 'F4', 'A4'),
    ('C3', 'E4', 'G4', 'C5'), ('G2', 'D4', 'G4', 'B4'), ('A2', 'C4', 'E4', 'A4'), ('G2', 'D4', 'G4', 'B4'),
    ('F2', 'C4', 'F4', 'A4'), ('C3', 'E4', 'G4', 'C5'), ('F2', 'C4', 'F4', 'A4'), ('G2', 'D4', 'G4', 'B4'),
    ('C3', 'E4', 'G4', 'C5'), ('G2', 'D4', 'G4', 'B4'), ('C3', 'E4', 'G4', 'C5'),
]


def add(buf: array, start: float, length: float, sample) -> None:
    n0 = int(start * RATE)
    for i in range(max(0, min(int(length * RATE), len(buf) - n0))):
        buf[n0 + i] += sample(i / RATE)


def marimba(buf: array, start: float, f: float, gain: float, hold: float) -> None:
    """A wooden bar: a quick knock, the fundamental ringing briefly and the bar's high overtones dying fast."""
    decay = 0.22 + 0.25 * min(hold, 1.0)

    def s(t: float) -> float:
        env = min(1.0, t / 0.003) * math.exp(-t / decay)
        return gain * env * (math.sin(2 * math.pi * f * t) + 0.35 * math.sin(2 * math.pi * f * 3.93 * t) * math.exp(-t / 0.04))

    add(buf, start, decay * 6, s)


def pluck(buf: array, start: float, f: float, gain: float) -> None:
    """A round plucked bass note."""

    def s(t: float) -> float:
        env = min(1.0, t / 0.005) * math.exp(-t / 0.28)
        return gain * env * (math.sin(2 * math.pi * f * t) + 0.3 * math.sin(4 * math.pi * f * t))

    add(buf, start, 1.4, s)


def blip(buf: array, start: float, f: float, gain: float) -> None:
    """A short, soft chord tone, like a muted ukulele."""

    def s(t: float) -> float:
        env = min(1.0, t / 0.004) * math.exp(-t / 0.09)
        return gain * env * (math.sin(2 * math.pi * f * t) + 0.2 * math.sin(6 * math.pi * f * t))

    add(buf, start, 0.5, s)


def kick(buf: array, start: float, gain: float) -> None:
    """A soft, low thump: a sine falling from 110 to 50 Hz."""

    def s(t: float) -> float:
        phase = 2 * math.pi * (50 * t + 60 * 0.03 * (1 - math.exp(-t / 0.03)))
        return gain * math.exp(-t / 0.09) * math.sin(phase)

    add(buf, start, 0.45, s)


def shaker(buf: array, start: float, gain: float, rng: random.Random) -> None:
    """A tiny burst of high noise (each sample minus the last keeps only the hiss)."""
    last = [0.0]

    def s(t: float) -> float:
        v = rng.uniform(-1, 1)
        out, last[0] = v - last[0], v
        return gain * min(1.0, t / 0.006) * math.exp(-t / 0.03) * out

    add(buf, start, 0.15, s)


def main(out: str, seconds: float) -> None:
    n = int(seconds * RATE)
    rng = random.Random(7)
    mel, band = array('f', bytes(4 * n)), array('f', bytes(4 * n))
    at = lambda bar, slot: bar * 8 * EIGHTH + slot * EIGHTH + (SWING if slot % 2 else 0.0)
    for bar, (notes, (bass, *tones)) in enumerate(zip(MELODY, CHORDS)):
        for slot, note in enumerate(notes):
            if note in ('-', '.'):
                continue
            hold = 1 + next((k for k, x in enumerate(notes[slot + 1:]) if x != '-'), len(notes) - slot - 1)
            marimba(mel, at(bar, slot), freq(note), 0.30, hold * EIGHTH)
        last = bar == len(MELODY) - 1
        pluck(band, at(bar, 0), freq(bass), 0.16)
        if last:
            for k, tone in enumerate(tones):
                marimba(band, at(bar, 0) + 0.02 * k, freq(tone), 0.09, 1.0)
            kick(band, at(bar, 0), 0.22)
            continue
        pluck(band, at(bar, 4), freq(bass) * (1.5 if bar % 2 else 1.0), 0.13)
        for slot in (1, 3, 5, 7):
            for tone in tones:
                blip(band, at(bar, slot), freq(tone), 0.035)
        for slot in (0, 4):
            kick(band, at(bar, slot), 0.22)
        for slot in range(8):
            shaker(band, at(bar, slot), 0.05 if slot % 2 else 0.025, rng)
    mix = array('f', (mel[i] + band[i] for i in range(n)))
    # A smaller room than the lullaby's so the bounce stays crisp; slightly different left and right for width.
    left = reverb(mix, (0.0237, 0.0291, 0.0331, 0.0367), 0.6)
    right = reverb(mix, (0.0251, 0.0283, 0.0347, 0.0379), 0.6)
    peak = max(max(abs(v) for v in left), max(abs(v) for v in right))
    scale = 0.56 / peak  # about -5 dBFS: lively but not loud
    fade_in, fade_out = 0.3 * RATE, 2.5 * RATE
    frames = bytearray()
    for i in range(n):
        g = scale * min(1.0, i / fade_in, (n - i) / fade_out)
        frames += struct.pack('<hh', int(32767 * left[i] * g), int(32767 * right[i] * g))
    with wave.open(out, 'wb') as w:
        w.setnchannels(2)
        w.setsampwidth(2)
        w.setframerate(RATE)
        w.writeframes(bytes(frames))
    print(f'wrote {out}: {seconds:.2f} s')


if __name__ == '__main__':
    main(sys.argv[1], float(sys.argv[2]) if len(sys.argv) > 2 else 29.4)
