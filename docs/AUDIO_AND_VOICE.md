---
tags: [audio]
---
# Audio and voice
- **Voice:** Kokoro-82M int8 via `kokoro-onnx` (Apache-2.0), CPU. Voices: `af_heart, af_bella, af_nicole, am_adam, am_michael, bf_emma, bm_george` (more in `voices-v1.0.bin`).
- **Music:** synthesized procedurally by `tools/synth.py` (numpy; deterministic by seed; no samples, no copyright). Moods: calm, uplift, tech, cinematic. Honest limit: tasteful ambient beds, not studio-grade composition.
- **SFX:** synthesized: whoosh (transitions), tick/pop (highlights), impact (title), shimmer (outro).
- **Mix:** narration at 0 dB, music ~ −20 dB, sidechain ducking (`sidechaincompress`) under voice, SFX −14 dB, final `loudnorm` to −16 LUFS (I), TP −1.5.
- **Subtitles:** burned into the composition. Word timing = proportional to characters within the clip's trimmed duration (silence trimmed by energy). Sync error measured in [[TESTING]]. Upgrade path: faster-whisper alignment ([[ROADMAP]]).
