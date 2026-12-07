"""The "you finished!" jingle (src/ui/feedback.ts finishFeedback): a marimba ta-da, made here in code so there is no
licence to clear.

Owner picked it on 2026-12-05, out of five options (marimba ta-da, xylophone sparkle, music-box tune, kalimba strum,
marimba "yay"). It uses the same marimba voice as the button taps (tools/sound/tap.py), so the two belong together:
a quick run up C5, E5, G5, then a C major chord with C6 on top, ringing out. 1.4 s, mono, 44.1 kHz, 16-bit WAV.

Usage: python3 tools/sound/finish.py [out_dir=assets/sounds]
"""
from __future__ import annotations

import math
import os
import struct
import sys
import wave

RATE = 44100
LENGTH = 1.4
PEAK = 0.6
C5, E5, G5, C6 = 523.25, 659.25, 783.99, 1046.5
# (ratio to the base pitch, loudness, decay time constant in seconds): the tap's partials, with a longer ring.
PARTIALS = [(1.0, 1.0, 0.16), (3.93, 0.35, 0.02), (9.2, 0.1, 0.006)]
# (start in seconds, pitch, note length in seconds, loudness)
NOTES = [
    (0.0, C5, 0.6, 1.0),
    (0.1, E5, 0.6, 1.0),
    (0.2, G5, 0.6, 1.0),
    (0.34, C6, 1.0, 1.0),
    (0.34, E5, 1.0, 0.6),
    (0.34, G5, 1.0, 0.6),
]


def note(base: float, sec: float) -> list[float]:
    return [
        sum(a * math.sin(2 * math.pi * base * r * i / RATE) * math.exp(-i / RATE / d) for r, a, d in PARTIALS)
        for i in range(int(RATE * sec))
    ]


def jingle() -> list[float]:
    out = [0.0] * int(RATE * LENGTH)
    for at, base, sec, amp in NOTES:
        start = int(RATE * at)
        for i, v in enumerate(note(base, sec)):
            if start + i < len(out):
                out[start + i] += v * amp
    # 2 ms fade-in and 50 ms fade-out keep it click-free.
    attack, tail, n = int(RATE * 0.002), int(RATE * 0.05), len(out)
    out = [v * min(1.0, i / attack) * min(1.0, (n - 1 - i) / tail) for i, v in enumerate(out)]
    peak = max(abs(v) for v in out)
    return [v / peak * PEAK for v in out]


def write(path: str, samples: list[float]) -> None:
    with wave.open(path, 'wb') as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(RATE)
        w.writeframes(b''.join(struct.pack('<h', int(round(s * 32767))) for s in samples))


if __name__ == '__main__':
    out_dir = sys.argv[1] if len(sys.argv) > 1 else 'assets/sounds'
    os.makedirs(out_dir, exist_ok=True)
    path = os.path.join(out_dir, 'finish.wav')
    write(path, jingle())
    print(path, os.path.getsize(path), 'bytes')
