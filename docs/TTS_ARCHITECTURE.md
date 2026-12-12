---
tags: [voice, architecture]
---
# TTS architecture

```
story.json lines (text + emotion tags)
   │  src/voice/markup.js      parse → segments {text, emotion, intensity, pace, pauses} → engine params (config/voice.json)
   ▼
src/voice/engine.js            per-segment cache key = sha1(engine, voice, text, params)  → build-cache/voice/<engine>/<key>.wav
   │   missing segments only →  tools/tts_chatterbox.py (primary, .venv-chatterbox) | tools/tts.py (Kokoro fallback, .venv)
   ▼
condition()  ffmpeg: trim silence → loudnorm (−19 LUFS per segment) → emotion gain (whisper −9 dB …) → 44.1 kHz mono
assemble()   concat segments with pauses/breaths → build/tts/<lineId>.wav
   ▼
build/timing.json  {start (script t), duration (measured), text}   → subtitles + validator (no overlaps) + cue sync
   ▼
mix (ducking, SFX, music, loudnorm −16) → mux → QA
```

## Decisions
- **Segment-level generation** gives each emotional phrase its own exaggeration/pace/temperature; a line like `[whisper]Shh…[/] [excited]We did it!` is two takes joined with a breath.
- **Identity**: Chatterbox voice = one fixed reference clip (`voices/narrator_ref.wav`) + fixed seed for every segment of every episode. Swap the clip to change the series voice (everywhere, consistently). Kokoro fallback = fixed voice id + pitch offset.
- **Cache / regeneration**: only segments whose text/emotion/params changed are synthesised. `story voice <ep> --only l05,l09` forces just those lines; `--force` redoes all; changing `config/voice.json` presets invalidates affected segments automatically (key includes params).
- **Sync**: line start times are authored in the story (anchored to animation beats); measured durations feed the validator (overlap check) and subtitles. Timing never drifts because every line is a separate file placed at its `t`.
- **Engines are subprocess workers** with arg arrays; no network at synthesis time after the one-time model download; no API keys.
- **Fallback**: `engine: "auto"` → Chatterbox if `.venv-chatterbox` exists, else Kokoro (ONNX, CPU, real-time). Both run on Windows 10 (CPU).

## Config (`config/voice.json`)
`emotions.<name>` = { exaggeration, cfg, temperature, pace, gainDb, kSpeed, kPitch }. Intensity (0–1) interpolates neutral→preset. Voices per speaker (`pip`, `narrator`).

## Watermark
Chatterbox embeds an inaudible Resemble "Perth" watermark in its output (library behaviour). Not removed; documented.
