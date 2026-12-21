"""Synthesize an old metal flip-lid lighter (no samples, no AI): lid flips open (two-part metal clink), flint wheel strike
(rough scrape + sparks), and the flame catches (soft whoosh + a hiss that fades out). Nothing after: the end stays silent.
Timeline (seconds): open 0.00, strike 0.23, flame 0.27. Usage: python3 make-lighter-sfx.py <out.wav>"""
import sys, wave
import numpy as np

SR = 48000; L = 1.8
rng = np.random.default_rng(9)
t = np.arange(int(L * SR)) / SR
out = np.zeros_like(t)

def lp(x, fc):
    a = np.exp(-2 * np.pi * fc / SR); y = np.empty_like(x); s = 0.0
    for i, v in enumerate(x): s = (1 - a) * v + a * s; y[i] = s
    return y
def hp(x, fc): return x - lp(x, fc)
def at(t0, sig):
    i = int(t0 * SR); n = min(len(sig), len(out) - i); out[i:i + n] += sig[:n]

def ping(f0s, dec, lvl, dur=0.4):
    tt = np.arange(int(dur * SR)) / SR
    s = sum(np.sin(2 * np.pi * f * tt + k) * np.exp(-tt / (dec * (1 - .12 * k))) for k, f in enumerate(f0s))
    tick = lp(rng.standard_normal(len(tt)), 6000) * np.exp(-tt / .002)
    return lvl * (s / len(f0s) + .6 * tick) * np.clip(tt / .0004, 0, 1)

# lid flips open: the classic two-part metal "ch-ching": the lid knocks the case, then hits its hinge stop and rings.
# Modal synthesis: a short noise excitation through many inharmonic brass/steel modes, plus a dull body knock.
def metal(t0, modes, lvl, knock=0.0, dur=0.35):
    tt = np.arange(int(dur * SR)) / SR
    ex = lp(rng.standard_normal(len(tt)), 9000) * np.exp(-tt / .0012)
    s = np.zeros_like(tt)
    for f, a, d in modes:
        f = f * (1 + .004 * rng.standard_normal())
        s += a * np.sin(2 * np.pi * f * tt + rng.random() * 6.28) * np.exp(-tt / d) * (1 - np.exp(-tt / .0003))
    th = np.sin(2 * np.pi * 520 * tt) * np.exp(-tt / .012) * knock
    at(t0, lvl * (s / max(1, len(modes)) * 2.2 + .9 * ex + th))
LID = [(1240, .5, .05), (2460, .8, .09), (3390, 1., .12), (4720, .9, .1), (5980, .7, .07), (7310, .5, .05), (8650, .35, .04), (10200, .2, .03)]
metal(0.000, LID, .55, knock=.9)                     # lid knocks the case
metal(0.022, [(f * 1.07, a, d * 1.4) for f, a, d in LID], .9, knock=.25)   # hinge stop: the bright ring
# flint wheel: a 70 ms rough scrape (ratchet) then a few sparks
# flint wheel: a fast ratchet of tiny metal clicks with grit under the thumb
for k in range(16):
    m = int(.004 * SR); g = hp(lp(rng.standard_normal(m), 8000), 2200) * np.exp(-np.arange(m) / SR / .0009)
    at(0.23 + k * .0055 * (1 + k * .04), .45 * g * (1 - k / 22))
n = int(.11 * SR); tt = np.arange(n) / SR
at(0.23, .25 * hp(lp(rng.standard_normal(n), 6000), 1500) * np.sin(np.pi * tt / .11))
for k in range(5):
    m = int(.006 * SR); at(0.25 + .012 * k + rng.random() * .006, .35 * hp(rng.standard_normal(m), 3000) * np.exp(-np.arange(m) / SR / .0015))
# flame catches: soft low whoosh, then a quiet hiss under the light
n = int(1.0 * SR); tt = np.arange(n) / SR
wh = lp(hp(rng.standard_normal(n), 150), 1100) * np.clip(tt / .03, 0, 1) * np.exp(-tt / .18)
hiss = lp(hp(rng.standard_normal(n), 900), 3500) * .12 * np.clip(tt / .1, 0, 1) * np.clip((0.85 - tt) / .35, 0, 1)
at(0.27, .9 * wh + hiss)

out *= np.clip((L - t) / .05, 0, 1)
out = out / np.abs(out).max() * .8
st = np.stack([out, np.roll(out, 24)], 1)
with wave.open(sys.argv[1], "wb") as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((st * 32767).astype("<i2").tobytes())
