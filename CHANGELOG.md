# Changelog
## Unreleased (3D)
- Nadya, Hendra, Sari: arm welded to the body is split at build time (`unweld`); a gap can show behind a curled hand at the hip.
- Background cut-out is now repeatable (seeded grabCut); Ratna/Wongso front images fixed.
- Nadya: raised raincoat hood built in Blender; `render --silhouette` shows it with backlight and the face in shadow (hidden otherwise).
- `local3d.py` / `RUN_LOCAL_3D.bat`: 2D canon -> 3D on the local NVIDIA GPU, with a review sheet against approved Bram (untested on Windows/GPU); `shape.py` uses CUDA when present.
- `kb_cli`: `dimas` and `sari` also build from their repo models (Sari fails the extreme-pose gate).
- `kb_cli build --char bram_santosa` now uses the approved Bram (same mesh, UVs, textures) on a Rigify rig with fingers and visemes; launcher menu 7 renders master stills.
- `blender_cli/` (`kb_blender_cli`): seven series characters from `characters_config.json` with MPFB2 + Rigify (doctor, install-assets, build, validate, render, export, sync-catalog), `RUN_KB_CLI.bat`, `catalog/characters_registry.json`, `tools/scene3d/kb_actor.py`. Existing models and scenes unchanged.
- Sari 3D model; optional `repaint` key in character spec (cleans projection bleed on dark outfits).
- Episode 2 (`demos/kb-eps2`); Bram hand texture fix (`tools/image3d/fix_hands.py`); Detective Bram TikTok kit.
- Google Drive upload of approved videos, full quality (`drive` workflow, `docs/DRIVE_UPLOAD.md`).
- Episode 1 in 3D (`demos/kb-eps1`); shared `tools/scene3d`; 37% faster Cycles profile; free GitHub Actions render.
- Face texture: close-up photo confined to the face contour, seams relaxed; jaw, wide/round/frown shape keys; skin/cloth roughness; lamp moved so it no longer cuts a shadow line across faces.
- `docs/PRODUCTION_RULES.md`, `PROGRESS.md`.
- Canon 2D -> rigged 3D characters (Bram, Dimas) with jaw/blink/brow keys and glasses (`tools/image3d`).
- 15 s 3D teaser `demos/kb-teaser3d`; release in `series/kantong-bukti/releases/` (voices are AI: disclose).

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
- Kantong Bukti: 15 s teaser for Eps 1 (`demos/evidence-noir-ep01-teaser`).
- Eps 1 and teaser use the owner's reference renders and Blender Cycles plates; phone clock 02.17; watch exactly 23.44 with crown out; Nadya face from eps 4; PROMPT.md synced to STORY.md.
