"""Synthesize breath sounds for Rasid (no samples, no AI): a short puff (blowing gun smoke) and a long exhale (cigar).
Soft band-limited air only, no clicks: slow attack, slow release.
Usage: python3 make-breath-sfx.py <puff.wav> <exhale.wav>"""
import sys, wave
import numpy as np

SR = 48000
rng = np.random.default_rng(5)

def lp(x, fc):
    a = np.exp(-2 * np.pi * fc / SR); y = np.empty_like(x); s = 0.0
    for i, v in enumerate(x): s = (1 - a) * v + a * s; y[i] = s
    return y

def band(x, lo, hi):
    return lp(x, hi) - lp(lp(x, lo), lo)

def save(path, x, peak):
    x = x / max(1e-9, np.abs(x).max()) * peak
    out = np.stack([x, np.roll(x, 60)], 1)
    with wave.open(path, "wb") as w:
        w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR)
        w.writeframes((out * 32767).astype("<i2").tobytes())

def breath(L, atk, rel, lo, hi):
    t = np.arange(int(L * SR)) / SR
    env = np.clip(t / atk, 0, 1) ** 1.5 * np.clip((L - t) / rel, 0, 1) ** 2
    return band(rng.standard_normal(len(t)), lo, hi) * env * (1 + .15 * np.sin(2 * np.pi * 7 * t))

save(sys.argv[1], breath(0.5, 0.06, 0.35, 350, 1800), 0.5)
save(sys.argv[2], breath(2.0, 0.25, 1.3, 250, 1400), 0.45)
