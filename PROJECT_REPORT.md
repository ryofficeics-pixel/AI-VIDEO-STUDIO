# AI-VIDEO-STUDIO — Project Report
Date: 2026-12-12 · Branch: `claude/clever-albattani-1etiip` · Status: **working core pipeline, 2 videos produced; UI, offline director and 3 planned demos not yet built.**

## 1. Goal
A personal, local, free, open-source studio that turns screenshots, images or an idea into a directed, animated MP4 with voice-over, captions, music and SFX. No paid APIs, no subscriptions, no GPU required. Screenshots are never altered; animation happens around them.

## 2. Environment audit (build machine)
| Item | Result |
|---|---|
| OS | Linux x86_64 VM (cloud container) |
| CPU / RAM / disk | 4 vCPU / 15 GiB / ~60 GiB free |
| GPU | **None** → no generative video/image models installed or claimed |
| Pre-installed | Python 3.13, Node 22, Git 2.43, FFmpeg 6.1.1, Chromium 158 (headless), Playwright |
| Missing at start | Tesseract, Kokoro, givemotion (installed since) |
| Network | npm, PyPI, HuggingFace and GitHub release downloads reachable; GitHub API limited to this repo |

## 3. Toolchain decisions
**Installed and verified by running:**
| Tool | Version | License | Role | Verified |
|---|---|---|---|---|
| givemotion | 0.1.8 | MIT | HTML/CSS/JS → MP4 renderer, virtual clock, transitions, camera | rendered 2 videos |
| Chromium (system) | 158 | BSD | frame capture | `givemotion doctor` |
| FFmpeg | 6.1.1 | LGPL/GPL | encode, mix, ducking, loudnorm, QA | used in every build |
| Kokoro-82M int8 ONNX + kokoro-onnx | model v1.0 / 0.6.1 | Apache-2.0 / MIT | local TTS (CPU) | ~2 s compute per 2.6 s speech |
| numpy, onnxruntime, soundfile | pinned in `requirements.txt` | BSD/MIT | TTS runtime, music/SFX synth | used |
| Tesseract | 5.3.4 (apt) | Apache-2.0 | OCR text + boxes (optional) | analysis ran with OCR |
| playwright-core | 1.66.0 | Apache-2.0 | screenshot capture (optional) | generated 5 demo-app screenshots |

**Evaluated, not installed:** ComfyUI (GPL, needs GPU), LTX-Video (custom license, large VRAM), Wan 2.1 (Apache-2.0, ~8 GB VRAM), FLUX.1-schnell (Apache-2.0, GPU), Blender (deferred), piper-tts (GPL, fallback TTS), faster-whisper (MIT, planned for word-level captions). **Rejected:** Remotion (non-OSI company license), GSAP (custom license; givemotion has an equivalent API), MCP servers (extra moving parts, no gain). Full table: `docs/TOOL_EVALUATION.md`. Caveat: GitHub API was repo-scoped, so "maintained" is judged from npm/PyPI/HuggingFace release dates, not commit history.

## 4. Architecture
```
INPUT → analyze (dims, colour, OCR) → DIRECTOR → storyboard.json
  → voice (Kokoro) → timing plan → compile (one HTML composition)
  → render (givemotion, motion blur auto) → audio mix → mux → QA
```
- **Director is replaceable:** contract = `storyboard.json` (spec in `docs/STORYBOARD_SPECIFICATION.md`). Currently Claude Code writes it (vision-capable); a heuristic offline director is planned.
- **Scene kinds implemented:** `title`, `screenshot` (contain-fit, never stretched; camera holds, spotlight rings), `statement`, `stat` (count-up), `outro`, `custom` (director-authored module). Declared in spec but **not yet implemented:** `product`, `steps`, `diagram`.
- **Timing:** scene duration = max(minDuration, narration + offset + 0.55 s); scenes overlap by 0.5 s transitions; narration starts after the transition.
- **Audio:** per-scene narration + synthesized SFX (whoosh, tick, pop, impact, shimmer) + procedural music bed; sidechain ducking; `loudnorm` to −16 LUFS; padded to video length.
- **Captions:** burned into the composition; timing proportional by character count within each line (not word-aligned).
- **QA gate (`src/qa.js`):** H.264, size, 30 fps, yuv420p, audio present, loudness within ±2 LU of −16, true peak ≤ −1 dB, duration, no black segments.

## 5. Code inventory
| File | Lines | Purpose |
|---|---|---|
| `src/cli.js` | 81 | commands: doctor, new, analyze, voice, build, render, qa, make |
| `src/compile.js` | 191 | storyboard + timing → HTML composition + audio cues |
| `src/audio.js` | 34 | TTS call, SFX/music generation, ffmpeg mix |
| `src/qa.js` | 21 | automated export checks |
| `src/storyboard.js` | 34 | validation + fact-check warnings |
| `src/styles.js` | 11 | 6 style presets (midnight, paper, aurora, mono, sunset, neonpop), 3 formats |
| `tools/tts.py`, `tools/synth.py`, `tools/capture.js` | 23 / 70 / 21 | Kokoro TTS, music + SFX synth, Playwright capture |
| `demos/pip-story/scenes/pip.js` | 76 | hand-directed scenes with CSS-drawn blocky characters |
Docs: 19 files in `docs/` (Obsidian vault, entry `docs/Home.md`) + `README.md`, `AGENTS.md`, `CHANGELOG.md`. Commits: 3 (docs foundation; pipeline + first video; custom scenes + second video).

## 6. Deliverables produced
| Video | Format | Length | Render time | Peak RSS | Loudness / peak | A/V delta | QA |
|---|---|---|---|---|---|---|---|
| **roblox-trending** — breakdown of the most-viewed short *visible in the user's feed screenshot* (3.4M views, Cora Roblox) | 1080×1920, 30 fps | 57.9 s | 104 s | 311 MB | −16.0 LUFS / −2.5 dBTP | 47 ms | pass |
| **pip-story** — original blocky-character fable, "Pip and Stage 101" | 1080×1920, 30 fps | 61.9 s | 84 s | 318 MB | −15.8 LUFS / −1.6 dBTP | 30 ms | pass |
Voice generation: 12–14 s per video. `givemotion check`: 0 errors (minor warnings only).
Files (git-ignored, delivered in chat): `roblox-trending.mp4`, `pip-story.mp4`.

## 7. Integrity notes
- Video 1 uses only facts visible in the screenshot. "Most watched" means highest count *in that screenshot*, not verified globally. The screenshot stays local (`projects/` is git-ignored).
- Video 2 is not based on a real video (I cannot watch videos). It uses no Roblox assets, logo or footage.
- No credentials or paid services are used anywhere.
- Free software ≠ free compute: rendering and TTS use local CPU time and electricity.

## 8. Known issues and limits
1. First frame of title scenes is blank (title animates in) — weak hook on frame 0.
2. Captions are character-proportional, not word-aligned; drift possible on long lines.
3. Music is procedural ambient/pop bed; not studio-grade. SFX are simple synth sounds.
4. Heavy motion blur on whip transitions (`--motion-blur auto`) — intentional but strong.
5. No automated unit tests yet (`npm test` has no tests); verification so far = real renders + QA gate + manual frame review via `givemotion snapshot`.
6. Captions can overlap lower image content in zoomed screenshot holds (mitigated by anchoring focus above the caption band).
7. Windows scripts, `scripts/install.sh|ps1`, and word-level alignment are documented but not written.

## 9. Not yet done (vs original brief)
- Local web UI (create project, upload, storyboard review/approve, per-scene regenerate, preview, export).
- Heuristic offline creative director.
- Scene kinds `product`, `steps`, `diagram`; 1:1 and 16:9 formats are implemented in code but **untested** with a render.
- Demos A (5-screenshot app presentation — assets generated in `demos/a-app-presentation/assets`, storyboard missing), B (written-brief explainer), C (product commercial).
- Install scripts, unit/e2e tests, measured caption-sync accuracy, `docs/DEMO_RESULTS.md` entry for pip-story.
- Phase 2 items: faster-whisper alignment, optional Ollama director, GPU b-roll via ComfyUI.

## 10. How to run
```bash
npm install && python3 -m venv .venv && .venv/bin/pip install -r requirements.txt   # + models/ (Kokoro, see docs/INSTALLATION.md)
node src/cli.js doctor
node src/cli.js make demos/pip-story            # build + render + QA
node src/cli.js make <project> --quality draft  # quick check
```
A project folder holds `assets/`, `storyboard.json`, optional `scenes/*.js`; output lands in `<project>/build/out/video.mp4`.

## 11. Recommended next steps
1. Heuristic director + `product`/`steps`/`diagram` scenes → demos A/B/C.
2. Local UI (loopback only).
3. Word-level captions via faster-whisper.
4. Tests + install scripts, then record results in `docs/DEMO_RESULTS.md`.
