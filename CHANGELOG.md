# Changelog
## 0.1.0 — unreleased
- Docs foundation, tool evaluation, environment audit.
- Toolchain: givemotion 0.1.8, Kokoro TTS (CPU), numpy music/SFX synth, Tesseract OCR, Playwright capture.
- Pipeline CLI: analyze, voice, build, render, qa, make. Scene kinds: title, screenshot, statement, stat, outro.
- First video: roblox-trending (portrait, 58 s). QA gate passes.
- Not yet: web UI, heuristic director, product/steps/diagram scene kinds, demos A/B/C, install scripts.
- Custom (director-authored) scene kind; demo `demos/pip-story` (62 s original story, QA pass, 84 s render, 318 MB peak).
- Demo `demos/evidence-noir`: 10 s Evidence-Bag Noir teaser (no voice-over) with layout/motion test.
- Fix: audio mix works for storyboards without narration.
- Demo `demos/evidence-noir-ep01`: 90 s episode 1 (Indonesian on-screen text).
- Indonesian narration: `tools/tts_id.py` (Supertonic 3, voice M2) + `demos/evidence-noir-ep01/narrate.js`.
- Kantong Bukti is now the main series; unrelated demos and reports moved to branch `archive/non-kantong-bukti`.
