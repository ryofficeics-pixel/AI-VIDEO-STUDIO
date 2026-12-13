# Changelog
## Pip agility pass
- `src/world/dyn.js` (finite-difference velocity context) + `agile()` in `anim.js`: lean into motion, turn roll, torso/hip counter-twist in gait, air stretch, landing squash, take-off anticipation, antenna/tail follow-through. Additive on poses, never moves the root → physics/clearance unchanged. Look and voice untouched. All 12 episodes re-rendered.

## Unreleased — voice v3 + explainers
- All 12 episodes re-voiced (cleaned TTS text, tiny-segment merge, exaggeration ≤0.6, Pip −1.5 st / narrator −3 st) and re-rendered, 60–70 s.
- Every episode ends with a narrated "how it works" card (`src/world/explainer.js`, per-episode `explainer.js`, narrator lines n1–n3 `explainer:true`). Max episode length 70 s.

## Unreleased — EP01 explainer
- EP01: added closing lever explainer card (58.4–70 s with 3 narrator lines (n1–n3, `explainer:true`, exempt from the 4-narrator cap); episode now 70 s; max episode length raised to 70 s by owner). Voice lines unchanged. Diagram: 1:3 arms, 10° tilt, rule push×effort arm = load×load arm, 1×3 = 3×1.

## Unreleased — voice fix
- Fixed: voice silence trim (`silenceremove stop_periods`) cut each segment at its first internal pause, truncating narration. Now trims leading/trailing silence only (`src/voice/engine.js`).
- Re-voiced and re-rendered EP01–EP12 (all QA pass). Lowered intensity/shortened text on hallucinated lines. ASR proxy (`tools/voice_qa.py`) still flags short exclamation lines; audio not auditioned by the agent.
- Continuity ledger (`canon/continuity.json`) intentionally not yet committed for EP01–EP12 (hook-repeat validator rejects the batch).

## 0.1.0 — unreleased
- Docs foundation, tool evaluation, environment audit.
- Toolchain: givemotion 0.1.8, Kokoro TTS (CPU), numpy music/SFX synth, Tesseract OCR, Playwright capture.
- Pipeline CLI: analyze, voice, build, render, qa, make. Scene kinds: title, screenshot, statement, stat, outro.
- First video: roblox-trending (portrait, 58 s). QA gate passes.
- Not yet: web UI, heuristic director, product/steps/diagram scene kinds, demos A/B/C, install scripts.
- Custom (director-authored) scene kind; demo `demos/pip-story` (62 s original story, QA pass, 84 s render, 318 MB peak).
- 3D foundation: `three` dependency, `src/world/pip.js` (Pixel Pip procedural rig), `demos/pip-turnaround`; docs: UNIVERSE_BIBLE, characters/, DECISION_LOG, PROJECT_STATUS. Episode length now 60 s. MICRO BUILD cast retired.
- Pip v0.2 (pale pink, girl, cuter). `src/world/benchlands.js` + `anim.js`; `demos/benchlands-intro` (10 s 3D universe intro, QA pass; render ≈50 s at 6 fps). Kokoro voices installed locally (models/ git-ignored).
- Story engine (`src/story/*`, CLI `story check|voice|mix|render|make|commit`, `canon/continuity.json`, 11 tests) and pilot EP01 "The Giant's Cup" (`episodes/ep01-giants-cup`, 60 s 3D). `npm test` now runs `test/*.test.js`.
- EP01: fixed object clipping; motion in `episodes/ep01-giants-cup/path.js` + collision tests (`test/ep01-path.test.js`).
- Physics bible: `docs/PHYSICS_RULES.md`; EP01 ballistic motion (G=40), no-teleport + airborne-accel tests.
- Story: premise forge (`story ideas`), season slate proposal, per-line pitch/speed, Pip voice af_heart (dramatic delivery), measured `dur` in story.json.
- Voice: Chatterbox (MIT) primary + Kokoro fallback; emotion-tagged script markup (`[excited 0.8]`, `[pause 0.3]`, `*stress*`); per-segment cache + ASR-gated takes; `story voice --only/--force/--engine`; `story retime`; docs VOICE_GUIDE/TTS_ARCHITECTURE/VOICE_TESTS/SETUP; 21 benchmark samples.
- Episodes 02–12 authored (physics modules + tests): coin/gyro, bell/resonance, static/herd, refraction lens, rolling inertia, wave surfing, field lines, Newton's cradle, catenary arch, density layers, ring map. Shared `src/world/{sim,runtime,acting}.js`, `src/story/captions.js` (no overlapping captions), `dim()` lighting hook.
- Fix: `voices()` now merges only measured `dur` into the on-disk story (a long voice job no longer overwrites edits made while it ran). `checkPip` airborne-accel check is per flight (contact bounces between hops are legal). `doctor` reports Chatterbox.
