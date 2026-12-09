"""Original procedural sound design for the TaSam intelligence scene (numpy only, no samples, no paid services).
Usage: python3 tools/make_sfx.py public/sfx
Writes: bed, bed-long, chime1-6, riser, data, swell, impact, scan, tick, endhit  (44.1 kHz stereo WAV)"""
import numpy as np, wave, sys, os

SR = 44100
rng = np.random.default_rng(2026)
out = sys.argv[1] if len(sys.argv) > 1 else "public/sfx"
os.makedirs(out, exist_ok=True)

def t(d): return np.arange(int(d * SR)) / SR

def save(name, st, peak=0.89):
    st = np.asarray(st, dtype=np.float64)
    if st.ndim == 1: st = np.stack([st, st], 1)
    m = np.abs(st).max() or 1
    st = st / m * peak
    with wave.open(os.path.join(out, name + ".wav"), "wb") as w:
        w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR)
        w.writeframes((st * 32767).astype(np.int16).tobytes())

def onepole_lp(x, fc):
    """one-pole low-pass, fc scalar or array"""
    fc = np.broadcast_to(np.asarray(fc, dtype=float), x.shape)
    a = np.exp(-2 * np.pi * fc / SR)
    y = np.empty_like(x); s = 0.0
    for i in range(len(x)):
        s = (1 - a[i]) * x[i] + a[i] * s; y[i] = s
    return y

def reverb(x, decay=2.2, mix=0.35, seed=0):
    """stereo convolution with exponentially decaying noise (diffuse hall), via FFT"""
    r = np.random.default_rng(seed)
    n = int(decay * SR); tt = np.arange(n) / SR
    env = np.exp(-6.9 * tt / decay)
    irs = []
    for ch in range(2):
        ir = r.standard_normal(n) * env
        ir = onepole_lp(ir, 5500.0) if n < 200000 else ir
        ir[: int(0.012 * SR)] *= np.linspace(0, 1, int(0.012 * SR))
        irs.append(ir / np.sqrt((ir ** 2).sum()))
    L = len(x) + n
    nfft = 1 << (L - 1).bit_length()
    X = np.fft.rfft(x, nfft)
    wet = np.stack([np.fft.irfft(X * np.fft.rfft(ir, nfft), nfft)[:L] for ir in irs], 1)
    dry = np.zeros((L, 2)); dry[: len(x)] = x[:, None]
    return dry * (1 - mix) + wet * mix * 3

def pan(x, p):  # p in [-1, 1], may be array
    p = np.broadcast_to(np.asarray(p, dtype=float), x.shape)
    return np.stack([x * np.sqrt((1 - p) / 2), x * np.sqrt((1 + p) / 2)], 1)

# ── bed: 12 s drone pad (D minor add9), swells toward the layer (6 s) and the end title (10.3 s) ──
D = 12.0; tt = t(D)
def note(f, det=0.0):
    ph = 2 * np.pi * f * tt
    return sum(np.sin(ph * k * (1 + det * k)) / k ** 1.6 for k in range(1, 7))
sub = np.sin(2 * np.pi * 36.71 * tt) * 0.9 + np.sin(2 * np.pi * 55.0 * tt) * 0.35
pad = sum(note(f, 0.0007 * (i % 2 * 2 - 1)) * a for i, (f, a) in enumerate([(146.83, .5), (220.0, .45), (329.63, .35), (349.23, .22), (440.0, .18)]))
lfo = 0.8 + 0.2 * np.sin(2 * np.pi * 0.11 * tt)
energy = np.interp(tt, [0, 1.0, 5.8, 6.1, 6.8, 9.8, 10.3, 11.2, 12], [0, .35, .8, 1.0, .6, .55, 1.0, .75, .6])
air = onepole_lp(rng.standard_normal(len(tt)), 900.0) * 0.6
bed = (sub * 0.9 * np.interp(tt, [0, 2, 12], [.3, .8, 1]) + pad * 0.28 * lfo + air * 0.25) * energy
bed = onepole_lp(bed, np.interp(tt, [0, 6, 10.3, 12], [700, 2400, 3200, 1800]))
st = np.stack([bed * (1 + 0.08 * np.sin(2 * np.pi * .07 * tt)), bed * (1 - 0.08 * np.sin(2 * np.pi * .07 * tt))], 1)
fade = np.minimum(1, tt / 1.2)[:, None] * np.minimum(1, (D - tt) / 0.6)[:, None]
save("bed", st * fade, peak=0.7)

# ── bed-long: 46 s version for the explainer, swelling on each chapter ──
D = 46.0; tt = t(D)
def note2(f, det=0.0):
    ph = 2 * np.pi * f * tt
    return sum(np.sin(ph * k * (1 + det * k)) / k ** 1.6 for k in range(1, 7))
sub = np.sin(2 * np.pi * 36.71 * tt) * 0.9 + np.sin(2 * np.pi * 55.0 * tt) * 0.35
chords = [[146.83, 220.0, 329.63, 349.23, 440.0], [130.81, 196.0, 293.66, 329.63, 392.0], [116.54, 174.61, 293.66, 349.23, 466.16], [146.83, 220.0, 293.66, 369.99, 440.0]]
bounds = [0, 11.5, 19.5, 30.2, 46]
pad = np.zeros_like(tt)
for ci in range(4):
    w = np.clip((tt - bounds[ci] + 1.5) / 3.0, 0, 1) * np.clip((bounds[ci + 1] + 1.5 - tt) / 3.0, 0, 1)
    pad += w * sum(note2(f, 0.0007 * (i % 2 * 2 - 1)) * a for i, (f, a) in enumerate(zip(chords[ci], [.5, .45, .35, .22, .18])))
lfo = 0.8 + 0.2 * np.sin(2 * np.pi * 0.09 * tt)
energy = np.interp(tt, [0, 1.5, 11, 11.5, 19, 19.5, 29.5, 30.5, 31.5, 35.5, 41.3, 41.8, 44, 46], [0, .35, .5, .6, .62, .7, .9, 1.0, .65, .7, .62, 1.0, .75, .55])
air = onepole_lp(rng.standard_normal(len(tt)), 900.0) * 0.6
bed = (sub * 0.9 * np.interp(tt, [0, 3, 46], [.3, .8, 1]) + pad * 0.28 * lfo + air * 0.25) * energy
bed = onepole_lp(bed, np.interp(tt, [0, 11, 20, 30.5, 41.8, 46], [700, 1400, 2000, 2800, 3200, 1800]))
st = np.stack([bed * (1 + 0.08 * np.sin(2 * np.pi * .07 * tt)), bed * (1 - 0.08 * np.sin(2 * np.pi * .07 * tt))], 1)
fade = np.minimum(1, tt / 1.5)[:, None] * np.minimum(1, (D - tt) / 0.8)[:, None]
save("bed-long", st * fade, peak=0.7)

# ── glass chimes (inharmonic partials), one per data source, pentatonic ──
for i, f0 in enumerate([880.0, 987.77, 1174.66, 1318.51, 1479.98, 1760.0]):
    tt = t(2.2)
    partials = [(1, 1, 2.2), (2.76, .5, 4.5), (5.4, .25, 7), (8.93, .12, 10)]
    x = sum(a * np.sin(2 * np.pi * f0 * r * tt) * np.exp(-tt * k) for r, a, k in partials)
    x *= np.minimum(1, tt / 0.002)
    save(f"chime{i + 1}", reverb(x, 1.8, 0.4, seed=i)[: int(2.2 * SR)], peak=0.6)

# ── riser: 4 s filtered noise + rising tone into the layer ──
tt = t(4.0)
noise = rng.standard_normal(len(tt))
x = onepole_lp(noise, 200 * (40 ** (tt / 4))) * (tt / 4) ** 2
tone = np.sin(2 * np.pi * np.cumsum(110 * (4 ** (tt / 4))) / SR) * (tt / 4) ** 3 * 0.4
save("riser", pan(x + tone, np.linspace(-.3, .3, len(tt))), peak=0.7)

# ── data shimmer: 6.5 s of tiny pitched grains (packets flowing) ──
tt = t(6.5); x = np.zeros((len(tt), 2))
for g in range(420):
    st0 = int(rng.uniform(0, 6.3) * SR); dur = int(0.03 * SR)
    f = rng.choice([2093, 2349, 2637, 3136, 3520]) * rng.uniform(.99, 1.01)
    gt = np.arange(dur) / SR
    grain = np.sin(2 * np.pi * f * gt) * np.exp(-gt * 120) * rng.uniform(.3, 1)
    x[st0:st0 + dur] += pan(grain, rng.uniform(-.8, .8))
env = np.interp(tt, [0, 1, 5, 6.5], [0, 1, .8, 0])[:, None]
save("data", x * env, peak=0.5)

# ── swell: 1 s reversed hall noise sucked into the impact ──
tt = t(1.0)
x = onepole_lp(rng.standard_normal(len(tt)), 3000.0) * np.exp(-tt * 4)
r = reverb(x, 1.2, .7, seed=9)[: len(tt)][::-1]
save("swell", r, peak=0.7)

# ── impact: deep boom + glass "shing" as the layer materialises ──
tt = t(3.0)
boom = np.sin(2 * np.pi * np.cumsum(np.interp(tt, [0, .25, 3], [90, 42, 36])) / SR) * np.exp(-tt * 2.2)
click = onepole_lp(rng.standard_normal(len(tt)), 2500.0) * np.exp(-tt * 40) * .6
shing = sum(np.sin(2 * np.pi * f * tt) * np.exp(-tt * k) * a for f, a, k in [(1567.98, .3, 3), (2349.3, .2, 4), (3135.96, .12, 5), (4186, .07, 6)])
x = boom * 1.0 + click + shing * .5
save("impact", reverb(x, 2.6, .3, seed=4)[: len(tt)], peak=0.89)

# ── scan: 1 s band sweep across the glass ──
tt = t(1.1)
x = onepole_lp(rng.standard_normal(len(tt)), 600 + 5000 * np.sin(np.pi * tt / 1.1)) * np.sin(np.pi * tt / 1.1) ** 2
x += np.sin(2 * np.pi * np.cumsum(800 + 1600 * tt / 1.1) / SR) * np.sin(np.pi * tt / 1.1) ** 3 * .15
save("scan", pan(x, np.linspace(-.7, .7, len(tt))), peak=0.6)

# ── tick: precise glass UI tick for each insight card ──
tt = t(0.5)
x = np.sin(2 * np.pi * 2637 * tt) * np.exp(-tt * 60) + np.sin(2 * np.pi * 5274 * tt) * np.exp(-tt * 90) * .4
x += onepole_lp(rng.standard_normal(len(tt)), 6000.0) * np.exp(-tt * 300) * .3
save("tick", reverb(x, .8, .25, seed=7)[: len(tt)], peak=0.6)

# ── end hit: sub drop + warm chord bloom + long tail under the title ──
tt = t(3.5)
sub = np.sin(2 * np.pi * np.cumsum(np.interp(tt, [0, .3, 3.5], [70, 36.7, 36.7])) / SR) * np.exp(-tt * 1.1)
chord = sum(note_f * 0 + np.sin(2 * np.pi * f * tt) * a for note_f, (f, a) in zip(range(5), [(293.66, .3), (440, .25), (587.33, .2), (659.25, .14), (880, .1)]))
chord *= np.minimum(1, tt / .08) * np.exp(-tt * .9)
shim = onepole_lp(rng.standard_normal(len(tt)), 7000.0) * np.exp(-tt * 6) * .25
save("endhit", reverb(sub + chord + shim, 3.0, .38, seed=12)[: len(tt)], peak=0.89)
print("sfx written to", out)
