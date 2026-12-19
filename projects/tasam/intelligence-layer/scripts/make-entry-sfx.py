"""Synthesize the room-entry sound for the Rasid film (no samples, no AI).
riser: a dark swelling tone + filtered air that pulls toward the logo light (no clicks, no top end).
hit:   one heavy cinematic hit when the light opens into the room: sub drop, body thud, low boom tail.
Usage: python3 make-entry-sfx.py <riser.wav> <hit.wav>"""
import sys, wave
import numpy as np

SR = 48000
rng = np.random.default_rng(11)

def lp(x, fc):  # one-pole low-pass, run twice
    a = np.exp(-2 * np.pi * fc / SR)
    for _ in range(2):
        y = np.empty_like(x); s = 0.0
        for i, v in enumerate(x):
            s = (1 - a) * v + a * s; y[i] = s
        x = y
    return x

def save(path, L, R):
    out = np.stack([L, R], 1)
    out /= max(1e-9, np.abs(out).max()) / 0.85
    with wave.open(path, "wb") as w:
        w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR)
        w.writeframes((out * 32767).astype("<i2").tobytes())

# riser: 2.4 s, ends exactly at the hit
L = 2.4; t = np.arange(int(L * SR)) / SR; p = t / L
f = 45 * 2 ** (p ** 2 * 1.6)                                    # pitch climbs ~1.6 octaves
ph = 2 * np.pi * np.cumsum(f) / SR
tone = np.sin(ph) + 0.4 * np.sin(2 * ph + 0.5) + 0.2 * np.sin(3 * ph + 1)
air = lp(rng.standard_normal(len(t)) * 0.5, 900)                   # soft, dark air
env = p ** 2.2 * np.minimum(1, (L - t) / 0.03)
r = (tone * 0.6 + air * (0.3 + 0.9 * p)) * env
save(sys.argv[1], r, np.roll(r, 90))

# hit: 4.5 s
L = 4.5; t = np.arange(int(L * SR)) / SR
sub = np.sin(2 * np.pi * np.cumsum(62 * np.exp(-t / 0.35) + 32) / SR) * np.exp(-t / 1.1)
body = np.sin(2 * np.pi * np.cumsum(140 * np.exp(-t / 0.05) + 70) / SR) * np.exp(-t / 0.16)
thud = lp(rng.standard_normal(len(t)), 420) * np.exp(-t / 0.07) * 3
boomL = lp(rng.standard_normal(len(t)), 180) * np.exp(-t / 1.4) * 1.6
boomR = lp(rng.standard_normal(len(t)), 180) * np.exp(-t / 1.4) * 1.6
att = np.minimum(1, t / 0.004)
base = (sub * 1.0 + body * 0.7 + thud) * att
fade = np.minimum(1, (L - t) / 0.4)
save(sys.argv[2], (base + boomL) * fade, (base + boomR) * fade)
print("ok")
