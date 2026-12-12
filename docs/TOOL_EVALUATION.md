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
| Tesseract | 5.3 | Apache-2.0 | CPU | apt/winget | yes | CLI | **ADOPT (optional)** |
| ComfyUI | active | GPL-3.0 | GPU strongly advised | heavy | yes | HTTP API | DEFER — no GPU here; useful only for b-roll backgrounds |
| LTX-Video | 2025-07 | custom "other" license — check before commercial use | ≥12 GB VRAM comfortable | heavy | partial | via ComfyUI | DEFER |
| Wan 2.1 T2V-1.3B | 2025-03 | Apache-2.0 | ~8 GB VRAM | heavy | partial | via ComfyUI | DEFER |
| FLUX.1-schnell | 2026-11 | Apache-2.0 | ≥12 GB VRAM (quantized less) | heavy | yes | via ComfyUI | DEFER — image b-roll only, never for UI |
| Blender | active | GPL | CPU render slow | 300 MB+ | yes | `bpy` | DEFER — only for 3D hero shots |
| Remotion | 4.0.549 | company license (not OSI) | CPU | npm | yes | good | REJECT — license |
| GSAP | 3.15 | "no charge" custom | — | npm | yes | — | REJECT — givemotion ships equivalent API |
| piper-tts | 1.9.1 | GPL-3.0 | CPU | pip | yes | — | ALT TTS if Kokoro unusable (GPL caveat) |
| faster-whisper | 1.2.1 | MIT | CPU ok (tiny.en) | pip + 75 MB | yes | — | **ADOPTED** for voice read-back QA (WER gate); later: word-level caption alignment |
| **Chatterbox (Resemble AI)** | 0.1.7, 2026-03; weights 2026-06 | MIT | CPU ok but slow (RTF ≈ 4–8: 25–85 s per short line); GPU much faster | pip (CPU torch) + 3.1 GB | yes | script | **ADOPT** primary expressive TTS; benchmark in [[VOICE_TESTS]] |
| ZONOS2 (Zyphra) | weights 2026-06 | Apache-2.0 | official server = Linux x86_64 + NVIDIA GPU; GGUF Q4_K 4.9 GB needs `zonos2.cpp` | heavy | no (official) | — | DEFER — not benchmarked here (no GPU; GitHub runtime repo out of session scope) |
| ZONOS3-Mini | weights 2026-11 | Apache-2.0 | 800M params / 100M active; ggml CPU runtime exists | medium | partial | — | WATCH — best future CPU candidate; benchmark when reachable |
| MCP servers | — | — | — | — | — | — | NOT NEEDED: adds moving parts; CLI + JSON files suffice |
**Chosen minimal chain:** givemotion + Chromium + ffmpeg + Kokoro(+numpy synth) + optional Tesseract/Playwright. Requirements [[HARDWARE_REQUIREMENTS]]; pins [[DEPENDENCIES]].
