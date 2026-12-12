#!/usr/bin/env python3
"""Procedural music + SFX (numpy). No samples, no licensing.
music: synth.py music <out.wav> <seconds> <mood> <bpm> <seed>
sfx:   synth.py sfx <out_dir>   -> whoosh.wav tick.wav pop.wav impact.wav shimmer.wav
"""
import sys, os, numpy as np, soundfile as sf
SR = 44100
def env(n, a, r):
    e = np.ones(n); na = min(n, int(a*SR)); nr = min(n, int(r*SR))
    if na: e[:na] = np.linspace(0, 1, na)
    if nr: e[-nr:] *= np.linspace(1, 0, nr)
    return e
def lp(x, k):  # one-pole lowpass
    y = np.zeros_like(x); a = k; acc = 0.0
    for i in range(len(x)): acc += a*(x[i]-acc); y[i] = acc
    return y
def lp_fast(x, k):
    from numpy.fft import rfft, irfft
    X = rfft(x); f = np.linspace(0, SR/2, len(X)); X *= 1/(1+(f/k)**4); return irfft(X, len(x))
def mtof(m): return 440*2**((m-69)/12)
MOODS = {  # root midi, chords as semitone offsets (minor/major triads), pattern
 'calm': (57, [(0,[0,3,7]),(8,[0,4,7]),(3,[0,4,7]),(10,[0,4,7])], 0.5),
 'uplift': (60, [(0,[0,4,7]),(7,[0,4,7]),(9,[0,3,7]),(5,[0,4,7])], 1.0),
 'tech': (57, [(0,[0,3,7]),(0,[0,3,7]),(5,[0,4,7]),(7,[0,4,7])], 1.0),
 'cinematic': (55, [(0,[0,3,7]),(8,[0,4,7]),(5,[0,3,7]),(7,[0,4,7])], 0.4),
}
def music(out, dur, mood, bpm, seed):
    rng = np.random.default_rng(seed); root, prog, drive = MOODS.get(mood, MOODS['uplift'])
    n = int(dur*SR); t = np.arange(n)/SR; mix = np.zeros(n); beat = 60/bpm; bar = beat*4
    for bi in range(int(dur/bar)+1):
        off, tri = prog[bi % len(prog)]; s = bi*bar; i0 = int(s*SR); i1 = min(n, int((s+bar)*SR))
        if i0 >= n: break
        tt = t[i0:i1]-s; ch = np.zeros(i1-i0)
        for iv in tri:
            f = mtof(root+12+off+iv)
            for d in (-0.4, 0.4): ch += np.sin(2*np.pi*f*(1+d*0.003)*tt) + 0.3*np.sin(4*np.pi*f*tt)
        mix[i0:i1] += 0.05*ch*env(i1-i0, 0.4, 0.5)
        bass = np.sin(2*np.pi*mtof(root-12+off)*tt)*env(i1-i0, 0.02, 0.3); mix[i0:i1] += 0.16*bass
        for k in range(8):  # pluck arp
            if rng.random() > 0.35+0.5*drive: continue
            a0 = int((s+k*beat/2)*SR)
            if a0 >= n: break
            note = root+24+off+tri[(k+bi) % 3] + (12 if k % 4 == 3 else 0)
            m = min(n-a0, int(0.5*SR)); tt2 = np.arange(m)/SR
            mix[a0:a0+m] += 0.07*np.sin(2*np.pi*mtof(note)*tt2)*np.exp(-tt2*7)
        if drive >= 0.9:  # soft kick on beats, hat on offbeats
            for k in range(4):
                a0 = int((s+k*beat)*SR)
                if a0 >= n: break
                m = min(n-a0, int(0.25*SR)); tt2 = np.arange(m)/SR
                mix[a0:a0+m] += 0.22*np.sin(2*np.pi*(45+90*np.exp(-tt2*30))*tt2)*np.exp(-tt2*14)
                h0 = a0+int(beat*SR/2)
                if h0+800 < n: mix[h0:h0+800] += 0.015*rng.standard_normal(800)*np.exp(-np.arange(800)/150)
    mix = lp_fast(mix, 5000); mix *= env(n, 1.5, 2.5)
    mix = np.tanh(mix*1.4)/1.4; mix /= max(1e-6, np.abs(mix).max()); sf.write(out, (mix*0.8).astype(np.float32), SR)
def sfx(d):
    os.makedirs(d, exist_ok=True); rng = np.random.default_rng(3)
    def w(name, x): x = x/max(1e-6, np.abs(x).max())*0.9; sf.write(os.path.join(d, name+'.wav'), x.astype(np.float32), SR)
    n = int(0.7*SR); t = np.arange(n)/SR; x = rng.standard_normal(n)  # whoosh: swept bandpass noise
    out = np.zeros(n); fc = 300+3500*np.sin(np.pi*t/0.7)**2
    for lo in range(0, n, 441):
        seg = x[lo:lo+441]; f = fc[lo]; out[lo:lo+441] = seg
    out = lp_fast(out, 4000) - lp_fast(out, 300); w('whoosh', out*np.sin(np.pi*t/0.7)**1.5)
    n = int(0.12*SR); t = np.arange(n)/SR; w('tick', np.sin(2*np.pi*1800*t)*np.exp(-t*60)+0.3*np.sin(2*np.pi*3600*t)*np.exp(-t*90))
    n = int(0.25*SR); t = np.arange(n)/SR; w('pop', np.sin(2*np.pi*(300+500*np.exp(-t*25))*t)*np.exp(-t*18))
    n = int(1.2*SR); t = np.arange(n)/SR; w('impact', (np.sin(2*np.pi*(40+120*np.exp(-t*8))*t)*np.exp(-t*3.5)+0.25*lp_fast(rng.standard_normal(n), 1500)*np.exp(-t*7)))
    n = int(1.6*SR); t = np.arange(n)/SR; s = sum(np.sin(2*np.pi*f*t) for f in (1318, 1760, 2093, 2637)); w('shimmer', s*np.exp(-t*2.2)*env(n, 0.05, 0.3))
    n = int(3.0*SR); t = np.arange(n)/SR; f = 180*(1+2.4*(t/3.0)**3); ph = 2*np.pi*np.cumsum(f)/SR; w('whirr', (np.sin(ph)+0.4*np.sin(2*ph)+0.1*lp_fast(rng.standard_normal(n), 800))*env(n, 0.1, 0.25)*(0.5+0.5*np.sin(2*np.pi*(8+14*(t/3.0)**3)*t)))  # rising spin whirr w/ flutter
    n = int(1.4*SR); t = np.arange(n)/SR; w('rattle', sum(np.exp(-((t-tk)**2)*0)*np.where(t>=tk, np.exp(-(t-tk)*220), 0)*np.sin(2*np.pi*(900+300*i%7)*(t-tk)) for i, tk in enumerate(np.cumsum(0.18*0.82**np.arange(30)))) if True else 0)  # decelerating chatter
    n = int(0.9*SR); t = np.arange(n)/SR; w('thump', np.sin(2*np.pi*(55+60*np.exp(-t*20))*t)*np.exp(-t*7)+0.3*lp_fast(rng.standard_normal(n), 400)*np.exp(-t*14))
    n = int(0.5*SR); t = np.arange(n)/SR; w('crack', lp_fast(rng.standard_normal(n), 9000)*np.exp(-t*70)+np.sin(2*np.pi*2400*t)*np.exp(-t*90)*0.5)
    n = int(2.2*SR); t = np.arange(n)/SR; w('ding', sum(a*np.sin(2*np.pi*f*t)*np.exp(-t*d) for a, f, d in ((1, 880, 2.0), (0.6, 2217, 3.0), (0.35, 3950, 4.5))))
    n = int(0.6*SR); t = np.arange(n)/SR; w('zap', lp_fast(rng.standard_normal(n), 6000)*np.exp(-t*30)*(0.5+0.5*np.sin(2*np.pi*90*t))+0.2*np.sin(2*np.pi*(1200-900*t)*t)*np.exp(-t*12))
    n = int(0.35*SR); t = np.arange(n)/SR; w('plink', np.sin(2*np.pi*1568*t)*np.exp(-t*14)+0.4*np.sin(2*np.pi*3136*t)*np.exp(-t*20))
if __name__ == '__main__':
    if sys.argv[1] == 'music': music(sys.argv[2], float(sys.argv[3]), sys.argv[4], float(sys.argv[5]), int(sys.argv[6]))
    else: sfx(sys.argv[2])
