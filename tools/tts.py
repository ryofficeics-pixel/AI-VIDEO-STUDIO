#!/usr/bin/env python3
"""Local TTS with Kokoro-82M (ONNX int8, Apache-2.0). CPU only.
Usage: tts.py <script.json> <out_dir>
script.json: {"voice":"af_heart","speed":1.0,"lines":[{"id":"s1","text":"..."}]}
Writes <out_dir>/<id>.wav and <out_dir>/tts_manifest.json (durations in s).
"""
import json, sys, os, soundfile as sf
from kokoro_onnx import Kokoro
root = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "models")
spec = json.load(open(sys.argv[1])); out = sys.argv[2]; os.makedirs(out, exist_ok=True)
k = Kokoro(os.path.join(root, "kokoro-v1.0.int8.onnx"), os.path.join(root, "voices-v1.0.bin"))
man = {}
for ln in spec["lines"]:
    lang = spec.get("lang", "en-us")
    s, sr = k.create(ln["text"], voice=ln.get("voice", spec.get("voice", "af_heart")), speed=ln.get("speed", spec.get("speed", 1.0)), lang=lang)
    import numpy as np
    nz = np.where(np.abs(s) > 0.01)[0]
    a, b = (int(nz[0]), int(nz[-1])) if len(nz) else (0, len(s) - 1)
    s = s[max(0, a - int(0.04 * sr)): b + int(0.12 * sr)]  # trim silence, keep short pad
    p = os.path.join(out, ln["id"] + ".wav"); sf.write(p, s, sr)
    st = float(ln.get("pitch", 0))  # semitones; tempo preserved (ffmpeg rubberband) — for emotional colouring
    if st:
        import subprocess; q = p + ".tmp.wav"
        subprocess.run(["ffmpeg", "-y", "-v", "error", "-i", p, "-af", f"rubberband=pitch={2 ** (st / 12):.5f}", q], check=True); os.replace(q, p)
        s, sr = sf.read(p)
    man[ln["id"]] = {"file": p, "duration": len(s) / sr, "text": ln["text"]}
json.dump(man, open(os.path.join(out, "tts_manifest.json"), "w"), indent=1)
print(json.dumps({k: round(v["duration"], 2) for k, v in man.items()}))
