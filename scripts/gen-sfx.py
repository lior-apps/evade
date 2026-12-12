#!/usr/bin/env python3
"""Synthesize Evade's sound effects from scratch (no samples), so their provenance is ours.
Run from the repo root: python3 scripts/gen-sfx.py   (needs ffmpeg for the mp3 encode)"""
import math, random, struct, subprocess, wave

RATE = 44100

def write(name, samples):
    peak = max(abs(s) for s in samples) or 1
    with wave.open(f"/tmp/{name}.wav", "wb") as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(RATE)
        w.writeframes(b"".join(struct.pack("<h", int(s / peak * 0.89 * 32767)) for s in samples))
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", f"/tmp/{name}.wav", "-codec:a", "libmp3lame", "-q:a", "4",
                    "-metadata", "artist=Lior Polak", "-metadata", "comment=Synthesized by scripts/gen-sfx.py",
                    f"assets/audio/{name}.mp3"], check=True)

def explosion(dur=1.3):
    rnd, out, lp, phase = random.Random(7), [], 0.0, 0.0
    for i in range(int(dur * RATE)):
        t = i / RATE
        cutoff = 0.35 * math.exp(-t * 5) + 0.01            # noise gets darker as it decays
        lp += cutoff * (rnd.uniform(-1, 1) - lp)
        phase += 2 * math.pi * (38 + 70 * math.exp(-t * 9)) / RATE   # sub thump sweeping down
        out.append(lp * math.exp(-t * 3.2) * 1.6 + math.sin(phase) * math.exp(-t * 6) * 0.9)
    return out

def gameover(notes=(392.0, 311.13, 233.08, 174.61), step=0.22, tail=0.5):
    out = []
    for n, f in enumerate(notes):                          # descending minor arpeggio, soft triangle wave
        length = step + (tail if n == len(notes) - 1 else 0)
        for i in range(int(length * RATE)):
            t = i / RATE
            tri = 2 / math.pi * math.asin(math.sin(2 * math.pi * f * t))
            out.append(tri * min(1, t * 200) * math.exp(-t * (3 if n == len(notes) - 1 else 6)))
    return out

write("explosion", explosion())
write("gameover", gameover())
