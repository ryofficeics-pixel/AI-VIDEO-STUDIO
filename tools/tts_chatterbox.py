#!/usr/bin/env python3
"""Chatterbox TTS worker (MIT, local, CPU/CUDA). One model load, many segments.
Usage: tts_chatterbox.py <job.json> <out_dir>
job: {"reference": "voices/narrator_ref.wav" | null, "seed": 1234, "segments": [{"key","text","exaggeration","cfg","temperature"}]}
Writes <out_dir>/<key>.wav (mono) and <out_dir>/manifest.json. Skips segments whose wav already exists (segment cache)."""
import json, os, sys, time
import torch, torchaudio
job = json.load(open(sys.argv[1])); out = sys.argv[2]; os.makedirs(out, exist_ok=True)
dev = "cuda" if torch.cuda.is_available() else "cpu"
from chatterbox.tts import ChatterboxTTS
t0 = time.time(); model = ChatterboxTTS.from_pretrained(device=dev); load_s = time.time() - t0
import re, functools
import librosa
from faster_whisper import WhisperModel
asr = WhisperModel('tiny.en', device='cpu', compute_type='int8')
_norm = lambda x: re.sub(r"[^a-z' ]", ' ', x.lower().replace('-', '')).split()
def wer(ref, hyp):  # word error rate (edit distance)
    r, h = _norm(ref), _norm(hyp); d = [[0]*(len(h)+1) for _ in range(len(r)+1)]
    for i in range(len(r)+1): d[i][0] = i
    for j in range(len(h)+1): d[0][j] = j
    for i in range(1, len(r)+1):
        for j in range(1, len(h)+1): d[i][j] = min(d[i-1][j]+1, d[i][j-1]+1, d[i-1][j-1]+(r[i-1] != h[j-1]))
    return d[-1][-1] / max(1, len(r))
def transcribe(wav, sr):
    import numpy as np
    y = librosa.resample(wav.squeeze().cpu().numpy().astype('float32'), orig_sr=sr, target_sr=16000)
    segs, _ = asr.transcribe(y, language='en', beam_size=1); return ' '.join(x.text for x in segs)
_orig_inf = model.t3.inference  # Chatterbox hard-codes max_new_tokens=1000 (40 s); runaway samples are a known failure mode → cap per segment
def _cap(n): return lambda *a, **k: _orig_inf(*a, **{**k, "max_new_tokens": n})
def expected_s(text):  # generous upper bound on natural duration
    w = len(re.findall(r"[\w']+", text)); pauses = len(re.findall(r"\.\.\.|[,;:!?.—-]", text))
    return 0.6 + w * 0.45 + pauses * 0.2
ref = job.get("reference"); ref = ref if ref and os.path.exists(ref) else None
man = {"device": dev, "load_s": round(load_s, 1), "segments": {}}
for sg in job["segments"]:
    p = os.path.join(out, sg["key"] + ".wav")
    if os.path.exists(p): man["segments"][sg["key"]] = {"cached": True}; continue
    t = time.time(); cap_s = expected_s(sg["text"]) * 2.0 + 1.0; best = None; ex0 = sg.get("exaggeration", 0.5)
    for attempt in range(4):  # take: new seed, calmer exaggeration each retry; accept the first take the ASR can read back; else keep the best
        torch.manual_seed(job.get("seed", 1234) + attempt)
        model.t3.inference = _cap(int(cap_s * 25))
        ex = max(0.3, ex0 * (0.85 ** attempt)) if attempt else ex0
        w = model.generate(sg["text"], audio_prompt_path=ref, exaggeration=ex, cfg_weight=sg.get("cfg", 0.5), temperature=max(0.5, sg.get("temperature", 0.8) - 0.05 * attempt))
        d = w.shape[-1] / model.sr; e = wer(sg["text"], transcribe(w, model.sr)) if len(_norm(sg["text"])) > 2 else 0.0; capped = d >= cap_s * 0.97
        score = e + (0.5 if capped else 0)
        if best is None or score < best[2]: best = (w, d, score, attempt, e)
        if score <= job.get("max_wer", 0.34): break
        print("retry", sg["key"], f"wer={e:.2f} dur={d:.1f}s ex={ex:.2f}", flush=True)
    w, dur, _sc, att, werr = best; torchaudio.save(p, w.cpu(), model.sr)
    man["segments"][sg["key"]] = {"gen_s": round(time.time() - t, 1), "audio_s": round(dur, 2), "rtf": round((time.time() - t) / dur, 2), "wer": round(werr, 2), "takes": att + 1}
    print(sg["key"], man["segments"][sg["key"]], flush=True)
json.dump(man, open(os.path.join(out, "manifest.json"), "w"), indent=1)
