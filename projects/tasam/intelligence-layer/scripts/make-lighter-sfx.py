"""Synthesize an old metal flip-lid lighter (no samples, no AI): lid flips open (metal ping), flint wheel strike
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

# lid flips open: bright metal ping plus the hinge
at(0.00, ping([2650, 3980, 5710, 7420], .06, .9))
at(0.035, ping([1800, 2900], .03, .35, .15))
# flint wheel: a 70 ms rough scrape (ratchet) then a few sparks
n = int(.07 * SR); tt = np.arange(n) / SR
scr = hp(lp(rng.standard_normal(n), 7000), 1800) * (0.6 + 0.4 * np.sign(np.sin(2 * np.pi * 140 * tt))) * np.sin(np.pi * tt / .07) ** .5
at(0.23, .8 * scr)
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
