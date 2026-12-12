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
ref = job.get("reference"); ref = ref if ref and os.path.exists(ref) else None
man = {"device": dev, "load_s": round(load_s, 1), "segments": {}}
for sg in job["segments"]:
    p = os.path.join(out, sg["key"] + ".wav")
    if os.path.exists(p): man["segments"][sg["key"]] = {"cached": True}; continue
    torch.manual_seed(job.get("seed", 1234))  # same seed → same voice colour each segment
    t = time.time()
    w = model.generate(sg["text"], audio_prompt_path=ref, exaggeration=sg.get("exaggeration", 0.5), cfg_weight=sg.get("cfg", 0.5), temperature=sg.get("temperature", 0.8))
    torchaudio.save(p, w.cpu(), model.sr); dur = w.shape[-1] / model.sr
    man["segments"][sg["key"]] = {"gen_s": round(time.time() - t, 1), "audio_s": round(dur, 2), "rtf": round((time.time() - t) / dur, 2)}
    print(sg["key"], man["segments"][sg["key"]], flush=True)
json.dump(man, open(os.path.join(out, "manifest.json"), "w"), indent=1)
