# Project status (2026-12-12)
**Implemented & tested:** givemotion pipeline (analyze/voice/build/render/qa), synth audio, QA gate; 3D feasibility benchmark; Pip 3D rig v0.1 + turnaround render ([[docs/characters/PIXEL_PIP]]).
**Proposal awaiting approval:** Pip look, locations, voice.
**Planned:** story engine (hook validator, continuity ledger), Benchlands environment module, 3D `shot` scene kind, word-aligned captions, tests, pilot episode (60 s).
**Known limits:** no GPU; CPU render ≈ 5–6 fps for simple 3D (complex scenes unmeasured); Kokoro/Tesseract not installed in this container; no automated tests yet; rig is procedural, not skinned.

## Update — pilot EP01 "The Giant's Cup"
Implemented & tested: story engine (validator, ledger, CLI, 11 passing tests); pilot rendered 60 s, 1080×1920, 30 fps, −15.8 LUFS, QA gate pass (render ≈ 5 min, 6 fps, CPU only).
Creative self-review (not a pass/fail gate): story and lever lesson read clearly; weaknesses — hook frame 0 doesn't show the cup/shadow clearly, Pip is small or hidden in several shots, the Giant's hand shadow doesn't read as a hand, the lift moment is hard to see, cup looks grey, voices/music/SFX are placeholders (I have not listened to the audio), no lip-sync, no 16:9, ep not yet committed to the ledger.

## Update — season 1 authored (EP01–EP12), voice stack
**Implemented & tested (`npm test`, 105 tests):** physics modules + collision/law tests for all 12 episodes (`episodes/*/physics.js|path.js`, `test/ep*.test.js`); shared framework `src/world/{sim,runtime,acting}.js`; caption no-overlap guarantee (`src/story/captions.js`, tested on every story.json); `story retime` shifts lines that would overlap the measured voice durations; Chatterbox + Kokoro voice engine with emotion-tagged scripts.
**Voice (honest state):** Chatterbox (MIT) is the primary engine, Kokoro the fallback. Quality is judged only by proxy metrics (pitch spread, loudness dynamics, ASR read-back WER) — I cannot listen; the owner must audition `docs/assets/voice/*.mp3`. The accent follows the reference clip (a Kokoro `af_heart` render), so an Asian-inspired accent is **not** achievable without a licensed reference recording. CPU speed: ≈ 25–85 s per short line, ≈ 10–40 min per episode.
**Per-episode status:** see the table in [[docs/episodes/EPISODE_INDEX]] (authored / voiced / rendered / QA).
**Not done:** owner approval of Pip v0.2 and voices; ledger commits (`story commit`) for EP01–EP12; Zonos not benchmarked; no human listening test; no 16:9 variants.
