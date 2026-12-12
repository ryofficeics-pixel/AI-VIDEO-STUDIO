"""Objective audio metrics (proxies — NOT a substitute for listening): duration, pitch mean/std (semitones), dynamics, WER via whisper-tiny."""
import json, sys, glob, os, re, numpy as np, librosa
from faster_whisper import WhisperModel
wm = WhisperModel("tiny.en", device="cpu", compute_type="int8")
L = {i: (e, t) for i, e, t in json.load(open("bench/lines.json"))}
norm = lambda s: re.sub(r"[^a-z' ]", " ", s.lower()).split()
def wer(ref, hyp):
    r, h = norm(ref), norm(hyp); d = np.zeros((len(r)+1, len(h)+1), int); d[:,0] = range(len(r)+1); d[0,:] = range(len(h)+1)
    for i in range(1,len(r)+1):
        for j in range(1,len(h)+1): d[i,j] = min(d[i-1,j]+1, d[i,j-1]+1, d[i-1,j-1]+(r[i-1]!=h[j-1]))
    return d[-1,-1]/max(1,len(r))
rows = []
for eng, pat in (("chatterbox+ref", "bench/out_cb_ref/cb_ref_{}.wav"), ("chatterbox-default", "bench/out_cb_default/cb_default_{}.wav"), ("kokoro", "bench/out_kokoro/{}.wav")):
    for i, (emo, text) in L.items():
        p = pat.format(i)
        if not os.path.exists(p): continue
        y, sr = librosa.load(p, sr=16000); dur = len(y)/sr
        f0 = librosa.yin(y, fmin=70, fmax=500, sr=sr, frame_length=1024); rms = librosa.feature.rms(y=y, frame_length=1024, hop_length=256)[0]
        voiced = rms > np.percentile(rms, 40); f = f0[:len(rms)][voiced[:len(f0)]]; st = 12*np.log2(f/np.median(f))
        db = 20*np.log10(rms[voiced]+1e-6); segs, _ = wm.transcribe(y, language="en", beam_size=1); hyp = " ".join(s.text for s in segs)
        rows.append(dict(engine=eng, id=i, emotion=emo, dur=round(dur,2), f0_med=round(float(np.median(f))), pitch_std_st=round(float(np.std(st)),2), dyn_db=round(float(np.percentile(db,95)-np.percentile(db,10)),1), wer=round(wer(text, hyp),2)))
json.dump(rows, open("bench/metrics.json", "w"), indent=1)
for eng in dict.fromkeys(r["engine"] for r in rows):
    R = [r for r in rows if r["engine"] == eng]; m = lambda k: round(float(np.mean([r[k] for r in R])), 2)
    print(f"{eng:20s} n={len(R)} pitch_std={m('pitch_std_st')} st  dyn={m('dyn_db')} dB  WER={m('wer')}  f0={m('f0_med')}Hz")
