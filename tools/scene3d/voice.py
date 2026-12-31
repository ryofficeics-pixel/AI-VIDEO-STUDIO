"""Dialogue with Supertonic 3 (local; disclose AI voice). Usage: voice.py <scene_dir>
lines.json: [who, voice, text, earliest_start, subtitle?]. Writes build/<i>.wav and build/env.json."""
import json, os, sys
import numpy as np, soundfile as sf
from supertonic import TTS

HERE = os.path.abspath(sys.argv[1]); OUT = os.path.join(HERE, "build"); os.makedirs(OUT, exist_ok=True)
tts = TTS(model="supertonic-3", auto_download=True)
env, free = [], 0.0
for i, (who, voice, text, start, *sub) in enumerate(json.load(open(os.path.join(HERE, "lines.json")))):
    wav, _ = tts.synthesize(text, voice_style=tts.get_voice_style(voice), lang="id", total_steps=16, speed=1.02)
    x = np.asarray(wav).squeeze(); sr = tts.sample_rate
    nz = np.where(np.abs(x) > .01)[0]
    x = x[max(0, nz[0] - int(.02 * sr)): nz[-1] + int(.08 * sr)]
    sf.write(os.path.join(OUT, f"{i}.wav"), x, sr)
    hop = int(sr / 24)
    rms = np.array([np.sqrt(np.mean(x[k:k + hop] ** 2)) for k in range(0, len(x), hop)])
    start = max(start, round(free + .35, 2))          # lines never overlap
    free = start + len(x) / sr
    env.append({"who": who, "text": text, "sub": sub[0] if sub else text, "start": start, "dur": len(x) / sr,
                "env": (rms / rms.max()).round(3).tolist()})
    print(who, start, round(len(x) / sr, 2), text)
json.dump(env, open(os.path.join(OUT, "env.json"), "w"))
