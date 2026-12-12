---
tags: [setup]
---
# Installation
Requirements: Node ≥ 20, Python ≥ 3.10, ffmpeg ≥ 6, a Chromium (givemotion auto-detects or `npx givemotion install`), ~1 GB disk. No GPU needed.

## Linux / macOS
```bash
./scripts/install.sh      # npm ci, python venv, Kokoro model download, tesseract check
node src/cli.js doctor    # verify everything by actually running it
```
## Windows (PowerShell)
```powershell
./scripts/install.ps1     # same steps; install ffmpeg (winget install Gyan.FFmpeg) and Tesseract (UB-Mannheim build) first
node src/cli.js doctor
```
Everything is local: `node_modules/`, `.venv/`, `models/` are git-ignored. Nothing is installed globally except OS packages you choose (ffmpeg, tesseract).
Model files (Apache-2.0): Kokoro int8 ONNX (~92 MB) + voices (~28 MB) from the kokoro-onnx release `model-files-v1.0`.
Troubleshooting: [[TROUBLESHOOTING]]. Pins: [[DEPENDENCIES]].
