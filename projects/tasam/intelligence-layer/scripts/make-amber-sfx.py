"""Synthesize the amber-point entrance for the Tawsam open (no samples, no AI).
riser: dark air + rising tone that pulls the light into the amber point, with a short breath of silence before the hit.
toll:  one heavy entrance hit: a low bell toll (inharmonic partials), sub drop, body thud and a long rumble tail.
Usage: python3 make-amber-sfx.py <riser.wav> <toll.wav>"""
import sys, wave
import numpy as np

SR = 48000
rng = np.random.default_rng(23)

def lp(x, fc):  # one-pole low-pass, run twice
    a = np.exp(-2 * np.pi * fc / SR)
    for _ in range(2):
        y = np.empty_like(x); s = 0.0
        for i, v in enumerate(x):
            s = (1 - a) * v + a * s; y[i] = s
        x = y
    return x

def save(path, L, R, peak=0.89):
    out = np.stack([L, R], 1)
    out /= max(1e-9, np.abs(out).max()) / peak
    with wave.open(path, "wb") as w:
        w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR)
        w.writeframes((out * 32767).astype("<i2").tobytes())

# ---- riser: 2.6 s; sound stops 0.1 s before the end (the in-breath before the hit)
L = 2.6; t = np.arange(int(L * SR)) / SR; p = t / (L - 0.1)
f = 40 * 2 ** (np.clip(p, 0, 1) ** 2.2 * 2.0)
ph = 2 * np.pi * np.cumsum(f) / SR
tone = np.sin(ph) + 0.35 * np.sin(2.01 * ph) + 0.15 * np.sin(3 * ph + 1)
air = lp(rng.standard_normal(len(t)), 500 + 1400 * np.clip(p, 0, 1).mean())
air2 = lp(rng.standard_normal(len(t)), 1600) * np.clip(p, 0, 1) ** 3
env = np.clip(p, 0, 1) ** 2.4 * np.clip((L - 0.1 - t) / 0.012, 0, 1)
r = (tone * 0.55 + air * 0.5 + air2 * 0.6) * env
save(sys.argv[1], r, np.roll(r, 120), 0.8)

# ---- toll: 6 s
L = 6.0; t = np.arange(int(L * SR)) / SR
atk = np.clip(t / 0.004, 0, 1)
base = 73.4  # D2: dark and heavy
# (ratio, level, decay seconds): hum, prime, tierce, quint, nominal and upper partials of a big bell
parts = [(0.5, .55, 4.5), (1.0, 1.0, 3.6), (1.19, .55, 2.6), (1.5, .35, 2.0), (2.0, .5, 1.8), (2.51, .25, 1.1), (2.98, .18, .8), (4.07, .1, .5)]
bellL = np.zeros_like(t); bellR = np.zeros_like(t)
for k, (ra, lv, dc) in enumerate(parts):
    fr = base * ra
    bellL += lv * np.sin(2 * np.pi * fr * t + k) * np.exp(-t / dc) * (1 + .25 * np.sin(2 * np.pi * (0.9 + .3 * k) * t))
    bellR += lv * np.sin(2 * np.pi * fr * 1.0015 * t + k * 1.7) * np.exp(-t / dc) * (1 + .25 * np.sin(2 * np.pi * (1.1 + .3 * k) * t + 1))
sub = np.sin(2 * np.pi * np.cumsum(70 * np.exp(-t / 0.3) + 29) / SR) * np.exp(-t / 1.6)
body = np.sin(2 * np.pi * np.cumsum(160 * np.exp(-t / 0.04) + 58) / SR) * np.exp(-t / 0.22)
crack = lp(rng.standard_normal(len(t)), 2200) * np.exp(-t / 0.05)
rumL = lp(rng.standard_normal(len(t)), 110) * np.exp(-t / 1.8)
rumR = lp(rng.standard_normal(len(t)), 110) * np.exp(-t / 1.8)
sat = lambda x: np.tanh(1.6 * x) / np.tanh(1.6)
mixL = sat(0.55 * bellL / 2.2 + 0.9 * sub + 0.6 * body + 0.35 * crack) + 2.5 * rumL
mixR = sat(0.55 * bellR / 2.2 + 0.9 * sub + 0.6 * body + 0.35 * crack) + 2.5 * rumR
fade = np.clip((L - t) / 0.6, 0, 1)
save(sys.argv[2], mixL * atk * fade, mixR * atk * fade)
