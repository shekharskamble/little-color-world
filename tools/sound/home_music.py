"""Home screen music (src/features/home/useHomeMusic.ts): the App Store trailer's bouncy marimba tune
(tools/store/bouncy.py), made into a seamless loop. Owner request 2026-12-05.

The trailer plays 15 bars and ends on a held chord. The loop plays the first 14 (28 s at 120 bpm). Bar 14 is on G
and turns back to C at bar 1, so the tune flows round.

For a seamless loop, the 14 bars are rendered twice, back to back, and only the second pass is kept. Its start then
already holds the ringing notes and reverb tail carried over from the end of the first pass, which is exactly what
the end of the loop feeds into it. There are no fades. Original, made in code, so there is no licence to clear.

Writes assets/sounds/home-music.m4a (AAC 128 kb/s stereo, 48 kHz, via macOS afconvert).

Usage: python3 tools/sound/home_music.py [out=assets/sounds/home-music.m4a]
"""
from __future__ import annotations

import os
import random
import struct
import subprocess
import sys
import tempfile
import wave
from array import array

sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..', 'store'))
from bouncy import CHORDS, EIGHTH, MELODY, SWING, blip, kick, marimba, pluck, shaker  # noqa: E402
from music import RATE, freq, reverb  # noqa: E402

BARS = 14
BAR = 8 * EIGHTH
LOOP = BARS * BAR  # 28 s
PEAK = 0.5  # a little under the trailer's 0.56: it sits under the taps; the player trims it further


def render() -> tuple[array, array]:
    n = int(2 * LOOP * RATE)
    rng = random.Random(7)
    mel, band = array('f', bytes(4 * n)), array('f', bytes(4 * n))
    for cycle in range(2):
        for bar in range(BARS):
            notes, (bass, *tones) = MELODY[bar], CHORDS[bar]
            at = lambda slot, b=bar: cycle * LOOP + b * BAR + slot * EIGHTH + (SWING if slot % 2 else 0.0)
            for slot, note in enumerate(notes):
                if note in ('-', '.'):
                    continue
                hold = 1 + next((k for k, x in enumerate(notes[slot + 1:]) if x != '-'), len(notes) - slot - 1)
                marimba(mel, at(slot), freq(note), 0.30, hold * EIGHTH)
            pluck(band, at(0), freq(bass), 0.16)
            pluck(band, at(4), freq(bass) * (1.5 if bar % 2 else 1.0), 0.13)
            for slot in (1, 3, 5, 7):
                for tone in tones:
                    blip(band, at(slot), freq(tone), 0.035)
            for slot in (0, 4):
                kick(band, at(slot), 0.22)
            for slot in range(8):
                shaker(band, at(slot), 0.05 if slot % 2 else 0.025, rng)
    mix = array('f', (mel[i] + band[i] for i in range(n)))
    left = reverb(mix, (0.0237, 0.0291, 0.0331, 0.0367), 0.6)
    right = reverb(mix, (0.0251, 0.0283, 0.0347, 0.0379), 0.6)
    start, end = int(LOOP * RATE), int(2 * LOOP * RATE)
    return left[start:end], right[start:end]


def main(out: str) -> None:
    left, right = render()
    peak = max(max(abs(v) for v in left), max(abs(v) for v in right))
    scale = PEAK / peak
    frames = bytearray()
    for l, r in zip(left, right):
        frames += struct.pack('<hh', int(32767 * l * scale), int(32767 * r * scale))
    with tempfile.TemporaryDirectory() as tmp:
        wav = os.path.join(tmp, 'loop.wav')
        with wave.open(wav, 'wb') as w:
            w.setnchannels(2)
            w.setsampwidth(2)
            w.setframerate(RATE)
            w.writeframes(bytes(frames))
        os.makedirs(os.path.dirname(out) or '.', exist_ok=True)
        subprocess.run(['afconvert', '-f', 'm4af', '-d', 'aac', '-b', '128000', wav, out], check=True)
    print(f'{out}: {LOOP:.1f} s loop, {os.path.getsize(out) // 1024} KB')


if __name__ == '__main__':
    main(sys.argv[1] if len(sys.argv) > 1 else 'assets/sounds/home-music.m4a')
