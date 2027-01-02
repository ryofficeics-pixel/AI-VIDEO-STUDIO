---
tags: [research]
---
# Tool evaluation (2026-12-12)
Method: registry metadata (npm, PyPI, HuggingFace) — GitHub API access was limited to this repo in the build session, so repo activity is inferred from release dates. Licenses are from package metadata. "Win" = Windows support.
| Candidate | Maintained (latest) | License | HW | Install | Win | Claude Code fit | Verdict |
|---|---|---|---|---|---|---|---|
| **givemotion** | 0.1.8, 2026-12-05 | MIT | CPU | `npm i`, zero deps | yes | built for agents (skill pack, `check`, `review`) | **ADOPT** — renderer |
| **FFmpeg** | 6.1 (system) | LGPL/GPL | CPU | apt/winget | yes | CLI | **ADOPT** |
| **Playwright** | 1.66.0, 2026-12-10 | Apache-2.0 | CPU | `playwright-core` + system Chromium | yes | CLI/API | **ADOPT (optional)** website capture only; rendering uses givemotion's CDP |
| **Kokoro-82M** | weights 2025-04; kokoro-onnx 0.6.1 | Apache-2.0 | CPU ok (2 s per 2.6 s speech measured, int8) | pip + 120 MB | yes | script | **ADOPT** TTS |
| **Supertonic 3** | 1.3.1 (2026) | code MIT, weights OpenRAIL-M | CPU ok | pip + model download | untested | script | **ADOPT (optional)** Indonesian narration |
| MMS-TTS ind / Piper id_ID news_tts | — | CC-BY-NC(-SA) 4.0 | CPU | pip | — | — | REJECT — non-commercial |
| Tesseract | 5.3 | Apache-2.0 | CPU | apt/winget | yes | CLI | **ADOPT (optional)** |
| ComfyUI | active | GPL-3.0 | GPU strongly advised | heavy | yes | HTTP API | DEFER — no GPU here; useful only for b-roll backgrounds |
| LTX-Video | 2025-07 | custom "other" license — check before commercial use | ≥12 GB VRAM comfortable | heavy | partial | via ComfyUI | DEFER |
| Wan 2.1 T2V-1.3B | 2025-03 | Apache-2.0 | ~8 GB VRAM | heavy | partial | via ComfyUI | DEFER |
| FLUX.1-schnell | 2026-11 | Apache-2.0 | ≥12 GB VRAM (quantized less) | heavy | yes | via ComfyUI | DEFER — image b-roll only, never for UI |
| Blender (`bpy` 5.1.2) | active | GPL-3.0 | CPU Cycles ~1 min per 1000x1250 plate (4 cores, measured) | pip wheel | yes | `bpy` | **ADOPT (optional)** still plates; full-motion Cycles too slow on CPU |
| MPFB2 (MakeHuman) | main, 2026-12 | GPL-3.0 code, CC0 system assets | CPU | extension + asset zips | yes | `bpy` | TRIAL — rigged humans; faces do not match the series renders |
| Blender 4.2 LTS + MPFB2 2.0.18 + Rigify | 2026-12 | GPL-3.0 (assets CC0) | CPU | installer + extension + 280 MB assets | yes | `bpy` | TRIAL (`blender_cli/`): rig, fingers, visemes pass the gate; faces are generic, not the canon likeness |
| TripoSG | 2026-12 | MIT | CPU, 15 GB RAM, ~35 min per mesh | 8 GB weights | yes | `torch`, `diffusers` | ADOPT (trial) — likeness from canon photo |
| Remotion | 4.0.549 | company license (not OSI) | CPU | npm | yes | good | REJECT — license |
| GSAP | 3.15 | "no charge" custom | — | npm | yes | — | REJECT — givemotion ships equivalent API |
| piper-tts | 1.9.1 | GPL-3.0 | CPU | pip | yes | — | ALT TTS if Kokoro unusable (GPL caveat) |
| faster-whisper | 1.2.1 | MIT | CPU ok (tiny.en) | pip + 75 MB | yes | — | PLANNED: word-level caption alignment |
| MCP servers | — | — | — | — | — | — | NOT NEEDED: adds moving parts; CLI + JSON files suffice |
**Chosen minimal chain:** givemotion + Chromium + ffmpeg + Kokoro(+numpy synth) + optional Tesseract/Playwright. Requirements [[HARDWARE_REQUIREMENTS]]; pins [[DEPENDENCIES]].

## Local image->3D
TripoSG (MIT), already used for Bram and Dimas. Its flashvdm folder (Tencent licence) and RMBG (non-commercial) are not used.
