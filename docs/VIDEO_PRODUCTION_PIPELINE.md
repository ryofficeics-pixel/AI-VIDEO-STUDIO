---
tags: [pipeline]
---
# Video production pipeline
CLI (`node src/cli.js …`), each step idempotent and file-based:
| Step | Command | Reads → Writes |
|---|---|---|
| new | `new <dir> --format landscape --duration 45` | `project.json` |
| ingest | `analyze <dir>` | `assets/*` → `analysis.json` |
| direct | `direct <dir> [--agent]` | analysis+brief → `storyboard.json` |
| voice | `voice <dir>` | storyboard → `build/tts/*.wav` |
| build | `build <dir>` | storyboard+tts → `build/composition.html`, `build/audio.wav` |
| render | `render <dir> [--scene s2] [--quality draft]` | → `build/out/video.mp4` |
| qa | `qa <dir>` | video → `build/qa.json` |
| all | `make <dir>` | analyze→direct→voice→build→render→qa |
| ui | `serve` | local app on http://127.0.0.1:4173 |
Timing: scene duration = max(minimum, narration + 0.6 s tail); scene start = Σ durations − Σ transition overlaps; narration starts 0.35 s after scene start. Captions are timed proportionally by characters within each narration line (see [[AUDIO_AND_VOICE]]).
