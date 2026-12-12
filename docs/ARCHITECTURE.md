---
tags: [architecture]
---
# Architecture
```
INPUT (images/brief/URL) → ingest+analyze → DIRECTOR → storyboard.json → [approve]
  → TTS (Kokoro) → timing → compile (HTML/CSS/JS, givemotion) → render (headless Chromium + ffmpeg)
  → audio (synth music/SFX + ducking mix) → mux → QA → out/video.mp4
```
| Stage | Module | Tech |
|---|---|---|
| Ingest/analysis | `src/ingest.js` | ffprobe/ffmpeg palette, Tesseract OCR boxes |
| Creative director | `src/director.js` **or an agent** | heuristic fallback; Claude Code (vision) writes `storyboard.json` |
| Storyboard contract | `src/storyboard.js` | validation, factual checks → [[STORYBOARD_SPECIFICATION]] |
| Voice | `tools/tts.py`, `src/audio.js` | Kokoro-82M ONNX int8, CPU |
| Scene production | `src/compile.js`, `src/styles.js` | storyboard → one givemotion HTML composition |
| Render | givemotion 0.1.8 | virtual clock, frame-exact, cached 1–2 s parts |
| Audio | `tools/synth.py`, `src/audio.js` | numpy synth music+SFX, ffmpeg sidechain ducking, loudnorm |
| QA | `src/qa.js` | ffprobe, ebur128, blackdetect, `givemotion check` |
| UI | `src/server.js`, `src/ui/` | Node `http` on 127.0.0.1, vanilla JS |

## Key decisions
- **One composition, one engine.** All scenes compile to a single deterministic HTML file; transitions use givemotion sequences. Scene regeneration re-renders only changed cached parts.
- **The director is replaceable.** The contract is the storyboard JSON; any agent (or a human) can author it. The built-in heuristic director guarantees a no-LLM, no-cost path but is intentionally conservative.
- **Facts via geometry.** Highlights are normalized boxes over the untouched screenshot; quoted UI text is validated against OCR.
- Project data lives in `projects/<name>/` (assets are read-only inputs; everything generated is in `build/`).
See [[VIDEO_PRODUCTION_PIPELINE]], [[TOOL_EVALUATION]].
