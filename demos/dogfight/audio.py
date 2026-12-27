"""Synthesised score + effects for the dogfight, driven by build/events.json -> build/audio.wav"""
import json, wave
from pathlib import Path
import numpy as np

SR, DUR = 48000, 60.0
N = int(SR * DUR)
B = Path(__file__).parent / "build"
E = json.loads((B / "events.json").read_text())
rng = np.random.default_rng(7)
T = np.arange(N) / SR
FT = np.arange(3600) / 60


def band(x, lo=20, hi=20000):
    f = np.fft.rfft(x)
    fr = np.fft.rfftfreq(len(x), 1 / SR)
    f *= (fr / (fr + lo + 1e-9)) ** 2 / (1 + (fr / hi) ** 4)
    return np.fft.irfft(f, len(x))


def noise(dur, lo=20, hi=20000):
    x = band(rng.standard_normal(int(SR * dur)), lo, hi)
    return x / (np.abs(x).max() + 1e-9)


def env(n, attack, decay):
    t = np.arange(n) / SR
    return np.minimum(1, t / max(attack, 1e-4)) * np.exp(-t / decay)


def put(bus, t, x, gain=1.0, pan=0.0):
    i = int(t * SR)
    if i >= N or i < 0:
        return
    x = x[: N - i]
    bus[0, i:i + len(x)] += x * gain * np.cos((pan + 1) * np.pi / 4)
    bus[1, i:i + len(x)] += x * gain * np.sin((pan + 1) * np.pi / 4)


sfx, mus = np.zeros((2, N)), np.zeros((2, N))

# ---- jet engines: level, pan and doppler follow the camera distance
base = [noise(DUR, 40, 500), noise(DUR, 200, 2500), noise(DUR, 1500, 7000)]
for k, track in enumerate(E["tracks"]):
    d = np.array([p[0] for p in track])
    side = np.array([p[1] for p in track])
    vel = np.clip(np.gradient(d) * 60, -250, 250)
    dist = np.interp(T, FT, d)
    pan = np.interp(T, FT, np.clip(side / (d + 1), -1, 1))
    rate = np.interp(T, FT, 1 - vel / 600)
    pos = (np.cumsum(rate) + k * 7919 * SR // 100) % (N - 2)
    idx = np.arange(N - 1)
    pos = pos[: N]
    rumble, roar, hiss = (np.interp(pos, idx, b[:-1]) for b in base)
    whine = sum(np.sin(2 * np.pi * np.cumsum(rate * f) / SR) / h for h, f in enumerate((310 + 37 * k, 623 + 71 * k), 1))
    near = 1 / (1 + (dist / 45) ** 1.4)
    x = rumble * (0.35 * near + 0.03) + roar * near * 0.55 + hiss * near ** 2 * 0.3 + whine * near * 0.018
    alive = np.ones(N) if k == 0 else np.clip((E["deaths"][k - 1] - T) * 20, 0, 1)
    x *= alive * (1.0 if k == 0 else 0.8)
    sfx[0] += x * np.cos((pan + 1) * np.pi / 4)
    sfx[1] += x * np.sin((pan + 1) * np.pi / 4)
    # fly-by whooshes at each close approach
    for i in range(30, 3570):
        if d[i] < 75 and d[i] == d[i - 30:i + 30].min() and (k == 0 or FT[i] < E["deaths"][k - 1]):
            w = noise(1.4, 120, 2800) * np.exp(-((np.arange(int(1.4 * SR)) / SR - 0.55) / 0.22) ** 2)
            put(sfx, FT[i] - 0.55, w, 0.9 * (1 - d[i] / 100), float(np.clip(side[i] / (d[i] + 1), -1, 1)))

# wind, stronger when low
low = np.interp(T, FT, np.clip(1 - np.array(E["cam"]) / 400, 0, 1))
sfx += noise(DUR, 250, 1600) * (0.05 + 0.07 * low)

# ---- guns and hits
for who, a, b in E["guns"]:
    for t in np.arange(a, b, 1 / 14):
        shot = noise(0.11, 90, 4200) * env(int(0.11 * SR), 0.001, 0.022)
        shot += np.sin(2 * np.pi * 95 * np.arange(len(shot)) / SR) * env(len(shot), 0.001, 0.03)
        put(sfx, t, shot, 0.55 if who < 0 else 0.33, 0.0 if who < 0 else 0.4 * (who - 1))
for t in E["hits"]:
    for j in range(5):
        n = int(0.5 * SR)
        tt = np.arange(n) / SR
        clang = sum(np.sin(2 * np.pi * f * (1 + 0.03 * j) * tt) for f in (523, 1291, 2177, 3391)) / 4
        put(sfx, t + j * 0.045 + rng.random() * 0.02, clang * env(n, 0.001, 0.07) + noise(0.5, 500, 8000) * env(n, 0.001, 0.03), 0.6, rng.uniform(-0.5, 0.5))
    # warning tone after each hit
    for j in range(3):
        n = int(0.11 * SR)
        put(sfx, t + 0.35 + j * 0.2, np.sign(np.sin(2 * np.pi * 1180 * np.arange(n) / SR)) * np.hanning(n) ** 0.2, 0.05)

# ---- missiles, lock tone, flares
for a, b in E["launches"]:
    dur = b - a
    w = noise(dur, 200, 3500) * np.linspace(1, 0.45, int(SR * dur)) * np.minimum(1, np.arange(int(SR * dur)) / (0.03 * SR))
    put(sfx, a, w, 0.75)
    put(sfx, a, noise(0.5, 40, 300) * env(int(0.5 * SR), 0.005, 0.15), 0.9)
    for j, t in enumerate(np.concatenate([np.arange(a - 1.3, a - 0.45, 0.16), np.arange(a - 0.45, a - 0.05, 0.07)])):
        n = int(0.05 * SR)
        put(sfx, t, np.sin(2 * np.pi * 1650 * np.arange(n) / SR) * np.hanning(n), 0.1)
for i in range(14):
    put(sfx, E["flares"] + i * 0.11, noise(0.35, 900, 7000) * env(int(0.35 * SR), 0.002, 0.09), 0.4, (-1) ** i * 0.6)

# ---- explosions: crack, boom with falling pitch, secondaries, debris
def boom(scale=1.0):
    n = int(4.5 * SR)
    tt = np.arange(n) / SR
    sub = np.sin(2 * np.pi * np.cumsum(28 + 75 * np.exp(-tt * 3.5)) / SR) * env(n, 0.004, 0.9)
    body = noise(4.5, 25, 420) * env(n, 0.006, 1.1) * 1.4
    crack = noise(4.5, 300, 9000) * env(n, 0.001, 0.12)
    crackle = noise(4.5, 700, 6000) * (rng.random(n) > 0.996) * env(n, 0.3, 1.2) * 5
    crackle = band(crackle, 200, 6000)
    return np.tanh((sub * 1.3 + body + crack + crackle) * 1.8 * scale)


for i, t in enumerate([E["launches"][0][1], *E["deaths"]]):
    g = 0.75 if i == 0 else 1.15
    put(sfx, t + 0.05, boom(), g)
    put(sfx, t + 0.21, boom(0.7), g * 0.55, 0.5)
    put(sfx, t + 0.43, boom(0.8), g * 0.65, -0.4)
    for j in range(14):
        put(sfx, t + 0.5 + rng.random() * 2, noise(0.25, 300, 4000) * env(int(0.25 * SR), 0.001, 0.04), 0.25, rng.uniform(-0.8, 0.8))

# ---- score: D minor, 120 BPM
hz = lambda m: 440 * 2 ** ((m - 69) / 12)


def tone(m, dur, attack=0.02, release=0.2, bright=6, detune=0.004):
    n = int((dur + release) * SR)
    tt = np.arange(n) / SR
    x = sum(np.sin(2 * np.pi * hz(m) * h * (1 + d) * tt + h) / h for h in range(1, bright + 1) for d in (-detune, 0, detune))
    e = np.minimum(1, tt / attack) * np.clip((dur + release - tt) / release, 0, 1)
    return x * e / 3


chords = [(38, [62, 65, 69]), (34, [58, 62, 65]), (41, [60, 65, 69]), (36, [60, 64, 67])]  # Dm Bb F C
for bar in range(29):
    t = bar * 2.0
    root, ch = chords[(bar // 2) % 4] if bar < 28 else chords[0]
    level = np.interp(t, [0, 8, 16, 30, 44, 56], [0.35, 0.55, 0.8, 0.9, 1.0, 1.0])
    for m in ch:
        put(mus, t, tone(m, 2.0, 0.7, 0.6, 5), 0.028 * level, (m % 5 - 2) * 0.25)
    put(mus, t, tone(root, 2.0, 0.1, 0.3, 4, 0.002), 0.09 * level)
    if t >= 8:  # string ostinato
        for s in range(16):
            m = ch[[0, 1, 2, 1][s % 4]] + (12 if s % 8 >= 4 else 0)
            put(mus, t + s * 0.125, tone(m, 0.08, 0.008, 0.05, 7), (0.055 if s % 4 == 0 else 0.032) * level, 0.35 * (-1) ** s)
    if t >= 14:  # taiko
        for beat, g in ((0, 1.0), (0.75, 0.55), (1.0, 0.8), (1.5, 0.6), (1.75, 0.45)):
            n = int(0.9 * SR)
            tt = np.arange(n) / SR
            drum = np.sin(2 * np.pi * np.cumsum(52 + 70 * np.exp(-tt * 28)) / SR) * env(n, 0.002, 0.22) + noise(0.9, 60, 900) * env(n, 0.001, 0.05) * 0.6
            put(mus, t + beat, drum, 0.3 * g * level)
# brass motif and swells at the turning points
for start, notes in ((16, [(62, 1), (65, 1), (69, 2)]), (30, [(69, 1), (67, 1), (65, 1), (64, 1)]), (44, [(62, 1), (65, 1), (70, 1), (69, 1)]), (52, [(69, 1), (72, 1), (74, 2)]), (56.5, [(74, 3.2)])):
    t = start
    for m, d in notes:
        for o in (0, -12):
            put(mus, t, tone(m + o, d * 0.95, 0.12, 0.3, 10, 0.003), 0.055)
        t += d
for m in (38, 50, 62, 66, 69, 74):  # D major resolve
    put(mus, 56.5, tone(m, 3.0, 0.6, 0.5, 8), 0.035)
for t in (*E["deaths"], 14.0, 30.0):
    r = noise(1.8, 2000, 12000) * np.linspace(0, 1, int(1.8 * SR)) ** 3
    put(mus, t - 1.8, r, 0.16)

# ---- mix: reverb, duck music under blasts, limit
n_ir = int(2.2 * SR)
size = 1 << int(np.ceil(np.log2(N + n_ir)))
for bus, wet in ((sfx, 0.14), (mus, 0.3)):
    for c in range(2):
        ir = band(rng.standard_normal(n_ir) * np.exp(-np.arange(n_ir) / SR / 0.55), 120, 5000)
        ir /= np.sqrt((ir ** 2).sum())
        rv = np.fft.irfft(np.fft.rfft(bus[c], size) * np.fft.rfft(ir, size), size)[:N]
        bus[c] += rv * wet
duck = np.ones(N)
for t in E["deaths"]:
    duck *= 1 - 0.55 * np.where(T > t, np.exp(-np.maximum(T - t, 0) / 0.8), 0)
mix = sfx * 0.75 + mus * duck * 1.1
mix = np.stack([band(mix[0], 25), band(mix[1], 25)])
mix = np.tanh(mix / np.percentile(np.abs(mix), 99.5) * 1.1)
mix *= 0.84 / np.abs(mix).max() * np.clip(T / 0.4, 0, 1) * np.clip((DUR - T) / 1.2, 0, 1)
with wave.open(str(B / "audio.wav"), "wb") as w:
    w.setnchannels(2)
    w.setsampwidth(2)
    w.setframerate(SR)
    w.writeframes((mix.T * 32767).astype("<i2").tobytes())
print("ok", float(np.abs(mix).max()), float(np.sqrt((mix ** 2).mean())))
