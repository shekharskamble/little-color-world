"""Button tap sounds (src/ui/feedback.ts): a warm wooden marimba "tok", made here in code so there is no licence to clear.

Owner picked the marimba on 2026-12-04, out of seven options (marimba, xylophone, water drop, toy boop, kalimba,
music box, pop).

Three pitches a major third apart (C5, E5, G5), so a run of taps sounds like a little tune instead of one click
repeated. Each note is a marimba-like mix of three decaying sines:
- the fundamental, ringing for about 90 ms
- the bar's strong 3.93x overtone, about 18 ms, for the wooden "knock"
- a faint 9.2x overtone, about 6 ms, for the mallet's attack

A 2 ms fade-in and a 6 ms fade-out keep it click-free. 350 ms, mono, 44.1 kHz, 16-bit WAV.

Usage: python3 tools/sound/tap.py [out_dir=assets/sounds]
"""
from __future__ import annotations

import math
import os
import struct
import sys
import wave

RATE = 44100
LENGTH = 0.35  # seconds; the tail is near silent well before this
PEAK = 0.55  # of full scale; the player's volume trims further

# Base pitches (Hz) for tap-1, tap-2, tap-3: C5, E5, G5.
PITCHES = [523.25, 659.25, 783.99]
# (ratio to the base pitch, loudness, decay time constant in seconds)
PARTIALS = [(1.0, 1.0, 0.09), (3.93, 0.35, 0.018), (9.2, 0.12, 0.006)]


def tok(base: float) -> list[float]:
    n = int(RATE * LENGTH)
    attack, tail = int(RATE * 0.002), int(RATE * 0.006)
    out = []
    for i in range(n):
        t = i / RATE
        s = sum(a * math.sin(2 * math.pi * base * r * t) * math.exp(-t / d) for r, a, d in PARTIALS)
        s *= min(1.0, i / attack) * min(1.0, (n - 1 - i) / tail)
        out.append(s)
    peak = max(abs(s) for s in out)
    return [s / peak * PEAK for s in out]


def write(path: str, samples: list[float]) -> None:
    with wave.open(path, 'wb') as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(RATE)
        w.writeframes(b''.join(struct.pack('<h', int(round(s * 32767))) for s in samples))


if __name__ == '__main__':
    out_dir = sys.argv[1] if len(sys.argv) > 1 else 'assets/sounds'
    os.makedirs(out_dir, exist_ok=True)
    for i, base in enumerate(PITCHES, 1):
        path = os.path.join(out_dir, f'tap-{i}.wav')
        write(path, tok(base))
        print(path, os.path.getsize(path), 'bytes')
