"""Synthesize the constellation-build sound for the Rasid scene (no samples, no AI).
Timings mirror BUILD_* in src/RasidIntro.tsx: a soft bell as each panel's stars settle,
a quiet sparkle as the floor ring closes, and a low pad that swells with the build and resolves."""
import sys, wave
import numpy as np

SR, FPS = 48000, 30
BUILD_PANEL0, BUILD_RING, BUILD_RING0, BUILD_RING_STEP, PANELS, ME = 34, 28, 44, 1.5, 7, 3
DONE = BUILD_PANEL0 + (PANELS - 1) * 14 + 12          # last panel framed
L = DONE / FPS + 3.6
t = np.arange(int(L * SR)) / SR
out = np.zeros((len(t), 2))

def add(sig, start, pan=0.0):
    i = int(start * SR); n = min(len(sig), len(t) - i)
    if n <= 0: return
    out[i:i + n, 0] += sig[:n] * (1 - pan) * 0.5 ** 0.5 * 1.2
    out[i:i + n, 1] += sig[:n] * (1 + pan) * 0.5 ** 0.5 * 1.2

def bell(f, dur, amp, attack=0.012):
    x = np.arange(int(dur * SR)) / SR
    env = np.minimum(1, x / attack) * np.exp(-x * 3.2 / dur * 2)
    s = np.sin(2 * np.pi * f * x) + 0.35 * np.sin(2 * np.pi * f * 2.76 * x) * np.exp(-x * 6) + 0.18 * np.sin(2 * np.pi * f * 5.4 * x) * np.exp(-x * 10)
    return amp * env * s

# rising pentatonic, one bell per panel (the client's panel warmer and a touch louder)
notes = [440.0, 493.9, 587.3, 659.3, 740.0, 880.0, 987.8]
for i in range(PANELS):
    f = notes[i] * (0.5 if i == ME else 1)
    add(bell(f, 2.2, 0.16 if i == ME else 0.11), (BUILD_PANEL0 + i * 14) / FPS, pan=np.sin(i * 1.9) * 0.6)

# floor ring: very soft glints (slow attack, so they shimmer rather than click)
rng = np.random.default_rng(7)
for k in range(BUILD_RING):
    f = rng.choice([1318.5, 1480.0, 1760.0, 1975.5, 2349.3])
    add(bell(f, 0.9, 0.022, attack=0.02), (BUILD_RING0 + k * BUILD_RING_STEP) / FPS, pan=np.sin(k / BUILD_RING * 2 * np.pi) * 0.8)

# pad: swells with the build, then resolves onto a full chord when the room is complete
sw = np.clip((t - 0.2) / (DONE / FPS - 0.2), 0, 1) ** 1.6
rel = np.where(t > DONE / FPS, np.exp(-(t - DONE / FPS) / 1.3), 1.0)
pad = sum(a * np.sin(2 * np.pi * f * t + p) for f, a, p in [(55, 0.5, 0), (82.4, 0.35, 1), (110, 0.3, 2), (164.8, 0.18, 3), (220.6, 0.1, 4)])
bloom = np.where(t > DONE / FPS, 1 - np.exp(-(t - DONE / FPS) / 0.25), 0) * sum(a * np.sin(2 * np.pi * f * t) for f, a in [(277.2, 0.06), (329.6, 0.06), (440, 0.04)])
padL = (pad * sw + bloom) * rel * 0.32
out[:, 0] += padL; out[:, 1] += padL * 0.98

out *= np.minimum(1, (len(t) - np.arange(len(t))) / (0.3 * SR))[:, None]   # tail fade
out /= max(1e-9, np.abs(out).max()) / 0.7
with wave.open(sys.argv[1], "wb") as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR)
    w.writeframes((out * 32767).astype("<i2").tobytes())
print(f"{L:.2f}s, done at frame {DONE}")
