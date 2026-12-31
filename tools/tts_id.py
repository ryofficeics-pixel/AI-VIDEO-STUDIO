#!/usr/bin/env python3
"""Indonesian narration with Supertonic 3 (local, CPU; weights OpenRAIL-M: disclose AI voice).
Usage: tts_id.py <clips.json> <out_dir> [voice]   clips.json: [[text, ...], ...] per shot.
Writes <out_dir>/<shot>_<line>.wav and durations.json."""
import json, os, sys
import numpy as np, soundfile as sf
from supertonic import TTS

shots = json.load(open(sys.argv[1], encoding="utf-8")); out = sys.argv[2]; os.makedirs(out, exist_ok=True)
tts = TTS(model="supertonic-3", auto_download=True)
style = tts.get_voice_style(sys.argv[3] if len(sys.argv) > 3 else "M2")
durations = []
for i, lines in enumerate(shots):
    row = []
    for k, text in enumerate(lines):
        wav, _ = tts.synthesize(text, voice_style=style, lang="id", total_steps=16, speed=0.98)
        x = np.asarray(wav).squeeze(); sr = tts.sample_rate
        nz = np.where(np.abs(x) > 0.01)[0]
        x = x[max(0, nz[0] - int(0.04 * sr)): nz[-1] + int(0.12 * sr)]  # trim silence
        sf.write(os.path.join(out, f"{i}_{k}.wav"), x, sr); row.append(round(len(x) / sr, 2))
    durations.append(row)
json.dump(durations, open(os.path.join(out, "durations.json"), "w"))
print(json.dumps(durations))
