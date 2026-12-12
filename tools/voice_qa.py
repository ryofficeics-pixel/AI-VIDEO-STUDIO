#!/usr/bin/env python3
"""ASR round-trip check of generated narration (faster-whisper tiny.en, MIT, local). Flags lines whose transcript diverges from the script.
Usage: voice_qa.py <timing.json> -> prints per-line WER; exit 3 if any line > 0.5 (garbled/truncated).  An intelligibility proxy, not a naturalness score."""
import json, sys, re, librosa
from faster_whisper import WhisperModel
t = json.load(open(sys.argv[1])); wm = WhisperModel("tiny.en", device="cpu", compute_type="int8")
norm = lambda s: re.sub(r"[^a-z' ]", " ", s.lower().replace("-", "")).split()
def wer(r, h):
    r, h = norm(r), norm(h); d = [[0]*(len(h)+1) for _ in range(len(r)+1)]
    for i in range(len(r)+1): d[i][0] = i
    for j in range(len(h)+1): d[0][j] = j
    for i in range(1, len(r)+1):
        for j in range(1, len(h)+1): d[i][j] = min(d[i-1][j]+1, d[i][j-1]+1, d[i-1][j-1]+(r[i-1] != h[j-1]))
    return d[-1][-1] / max(1, len(r))
bad = 0
for k, v in t.items():
    segs, _ = wm.transcribe(librosa.load(v["file"], sr=16000)[0], language="en", beam_size=1); hyp = " ".join(s.text for s in segs); w = wer(v["text"], hyp); bad += w > 0.5
    print(f'{k} {v["duration"]:.1f}s WER={w:.2f} {"!!" if w > 0.5 else ""} | {hyp.strip()[:70]}')
sys.exit(3 if bad else 0)
