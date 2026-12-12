---
tags: [setup, voice]
---
# Setup (voice stack) — Linux/macOS/Windows 10 (CPU)

## Always-on baseline (Kokoro, real-time CPU)
See [[INSTALLATION]]. `python -m venv .venv` → `pip install -r requirements.txt` → models in `models/`.

## Expressive engine (Chatterbox, MIT)
Linux/macOS:
```
python3 -m venv .venv-chatterbox
.venv-chatterbox/bin/pip install --index-url https://download.pytorch.org/whl/cpu --extra-index-url https://pypi.org/simple torch==2.6.0 torchaudio==2.6.0
.venv-chatterbox/bin/pip install chatterbox-tts "setuptools<81" faster-whisper   # faster-whisper only for bench/analyze.py
```
Windows 10 (PowerShell, Python 3.11 recommended):
```
py -3.11 -m venv .venv-chatterbox
.venv-chatterbox\Scripts\pip install --index-url https://download.pytorch.org/whl/cpu --extra-index-url https://pypi.org/simple torch==2.6.0 torchaudio==2.6.0
.venv-chatterbox\Scripts\pip install chatterbox-tts "setuptools<81"
```
(`setuptools<81` is required: the `resemble-perth` watermarker needs `pkg_resources`, else `PerthImplicitWatermarker` is `None`.) First run downloads ≈3 GB of weights from Hugging Face (anonymous, free). NVIDIA GPU users: install the CUDA torch build instead for ~10× speed. `node src/cli.js doctor` reports which engines are available.

## Use
```
node src/cli.js story voice episodes/ep01-giants-cup                 # auto engine
node src/cli.js story voice episodes/ep01-giants-cup --engine kokoro # force fallback
node src/cli.js story voice episodes/ep01-giants-cup --only l05,l09  # regenerate individual lines
```
Series voice: replace `voices/narrator_ref.wav` (≥ 8 s, clean, **a voice you have the rights to use**) and re-run with `--force`.

## Disk/RAM
Chatterbox venv ≈ 1.5 GB + weights ≈ 3 GB; RAM ≈ 6–8 GB while generating.
