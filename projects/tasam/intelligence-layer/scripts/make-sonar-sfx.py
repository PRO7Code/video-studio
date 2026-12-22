"""Radar-sonar pulse (user's pick, option 5): a deep bass pulse with a soft sonar ping on top.
Writes public/sfx/sonar1..6.wav (original synthesis, no samples). Used in place of the piano chimes."""
import numpy as np, subprocess, sys, wave, os
sr = 48000
out = sys.argv[1] if len(sys.argv) > 1 else "public/sfx"
def sonar(f, d=2.0):
    x = np.arange(int(sr * d)) / sr
    fr = f * (1 + .5 * np.exp(-x * 30))
    b = np.sin(2 * np.pi * np.cumsum(fr) / sr) * np.exp(-x * 3) * np.minimum(1, x / .004)
    p = .18 * np.sin(2 * np.pi * f * 8 * x) * np.exp(-x * 3.5) * np.minimum(1, x / .003)
    y = b + p
    return y / np.abs(y).max() * .7
for i, f in enumerate([55, 58, 62, 55, 58, 62], 1):
    tmp = f"{out}/_sonar{i}.wav"
    with wave.open(tmp, "w") as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(sr)
        w.writeframes((sonar(f) * 32767).astype("<i2").tobytes())
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", tmp, "-af", "loudnorm=I=-13:TP=-1.5", "-ar", "48000", "-ac", "2", f"{out}/sonar{i}.wav"], check=True)
    os.remove(tmp)
