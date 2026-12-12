---
tags: [voice, tests, benchmark]
---
# Voice tests & benchmark (measured on this machine: 4 vCPU Xeon, no GPU, Python 3.13)

**Honesty note:** I (the agent) cannot listen to audio. Numbers below are *objective proxies* (pitch variation, loudness dynamics, ASR intelligibility). They do not prove "sounds natural" — **the owner's ear is the final judge** (samples in `docs/assets/voice/`).

## Candidate audit
| | Chatterbox (Resemble AI) | ZONOS2 (Zyphra) | ZONOS3-Mini (Zyphra, newer) | Kokoro-82M (existing) |
|---|---|---|---|---|
| License | **MIT** (code + weights, HF `ResembleAI/chatterbox`) | Apache-2.0 | Apache-2.0 | Apache-2.0 |
| Commercial use | yes | yes | yes | yes |
| Maintenance | pip 0.1.7 (2026-03), HF updated 2026-06 | HF updated 2026-06-22 | HF updated 2026-11-17 | stable |
| Size | ≈3.1 GB weights; 0.5B-class | f16 15.3 GB; Q4_K 4.9 GB (+dac 254 MB) | 800M total / 100M active | 82M |
| Hardware | CPU ok (RTF ≈ 3–8 measured), faster on CUDA | official server: **Linux x86_64 + NVIDIA GPU only**; CPU only through separate `zonos2.cpp` build | runtimes: CUDA/MLX/C++-ggml (CPU)/WebGPU; claims realtime on laptops | CPU real-time |
| Windows 10 | works on CPU (PyTorch wheels) | **no** official support | C++ runtime in principle | works |
| Emotion control | `exaggeration`, `cfg_weight`, temperature + reference clip | clone-centric (reference) | steerable emotion/pace per word (per model card) | speed only |
| Benchmarked here | **yes** | **no** — GitHub runtime repo outside this session's access; GPU absent | **no** — same reason | yes |

**Selection:** Chatterbox as primary — the only expressive candidate that I could install and measure here, MIT-licensed, Windows-capable on CPU. ZONOS2 is not usable on Windows/CPU out of the box; ZONOS3-Mini looks promising (small, steerable) and should be re-evaluated when a machine with GitHub access can build its runtime. Kokoro stays as the always-available fallback.

## Benchmark (7 dramatic lines × engine; `bench/lines.json`, `bench/analyze.py`)
Pitch-std = expressiveness proxy (semitones); dynamics = p95−p10 frame loudness (dB); WER = Whisper-tiny.en read-back (intelligibility).
| engine | pitch std (st) | dynamics (dB) | WER | median f0 (Hz) |
|---|---|---|---|---|
| chatterbox+ref | 5.9 | 11.83 | 0.06 | 253.71 |
| chatterbox-default | 4.99 | 8.44 | 0.03 | 207.71 |
| kokoro | 4.42 | 9.59 | 0.02 | 205.43 |

Per sample:
| engine | id | emotion | dur (s) | pitch std | dyn dB | WER |
|---|---|---|---|---|---|---|
| chatterbox+ref | b1_excited | excited | 6.32 | 4.73 | 10.1 | 0.0 |
| chatterbox+ref | b2_whisper | whisper | 5.8 | 7.09 | 14.5 | 0.07 |
| chatterbox+ref | b3_suspense | suspense | 7.36 | 6.37 | 14.7 | 0.14 |
| chatterbox+ref | b4_sad | sad | 7.36 | 5.67 | 13.5 | 0.0 |
| chatterbox+ref | b5_laugh | laugh | 7.0 | 6.56 | 11.1 | 0.16 |
| chatterbox+ref | b6_urgent | urgent | 4.32 | 3.9 | 6.5 | 0.0 |
| chatterbox+ref | b7_theatrical | dramatic | 9.16 | 7.0 | 12.4 | 0.05 |
| chatterbox-default | b1_excited | excited | 4.08 | 4.19 | 5.4 | 0.0 |
| chatterbox-default | b2_whisper | whisper | 4.36 | 4.57 | 10.4 | 0.07 |
| chatterbox-default | b3_suspense | suspense | 4.08 | 5.52 | 8.3 | 0.0 |
| chatterbox-default | b4_sad | sad | 5.36 | 5.81 | 13.0 | 0.0 |
| chatterbox-default | b5_laugh | laugh | 5.44 | 4.73 | 7.9 | 0.05 |
| chatterbox-default | b6_urgent | urgent | 3.08 | 3.9 | 5.1 | 0.0 |
| chatterbox-default | b7_theatrical | dramatic | 5.72 | 6.2 | 9.0 | 0.11 |
| kokoro | b1_excited | excited | 5.05 | 4.55 | 9.2 | 0.0 |
| kokoro | b2_whisper | whisper | 5.6 | 4.72 | 9.6 | 0.07 |
| kokoro | b3_suspense | suspense | 5.88 | 5.03 | 10.4 | 0.0 |
| kokoro | b4_sad | sad | 6.25 | 4.22 | 10.7 | 0.05 |
| kokoro | b5_laugh | laugh | 4.89 | 3.84 | 8.7 | 0.0 |
| kokoro | b6_urgent | urgent | 4.11 | 4.19 | 8.9 | 0.0 |
| kokoro | b7_theatrical | dramatic | 5.9 | 4.36 | 9.6 | 0.0 |

**Reading:** Chatterbox + reference clip is the most dynamic (pitch std 5.9 vs 4.4 st, dynamics 11.8 vs 9.6 dB) at slightly lower intelligibility (WER 0.06 vs 0.02). Generation speed on CPU: RTF ≈ 4–8 (a 5 s line takes ≈ 25–50 s); fine for batch production thanks to the segment cache, not for live use.

## Samples (listen!)
`docs/assets/voice/`: `chatterbox-ref_*.mp3` (primary), `chatterbox-default_*.mp3`, `kokoro_*.mp3` for b1 excited · b2 whisper · b3 suspense · b4 sad · b5 laugh · b6 urgent · b7 theatrical.

## Failure modes found (and what the pipeline does)
- **Babble / hallucination** on very short, high-exaggeration interjections (e.g. "UH-OH!") and **runaway** generation to the 40 s token limit. Mitigations in `tools/tts_chatterbox.py`: per-segment token cap, ASR read-back (WER) per take, up to 3 takes with a new seed and calmer exaggeration, best take kept; exaggeration capped at 1.0 in presets; CAPS stress only on words ≥ 4 letters.
- Segments ≤ 2 words are not ASR-checked (too short for reliable read-back) — review by ear.
- `tools/voice_qa.py` re-checks any finished episode (exit 3 if a line is garbled).
- Accent: Chatterbox reproduces the *reference clip's* accent. The shipped reference (`voices/narrator_ref.wav`) is a Kokoro `af_heart` clip, i.e. a warm American teacher voice. An **Asian-inspired accent is not achievable honestly without a licensed reference recording**; see VOICE_GUIDE.

## Pipeline test (script → audio → video)
EP01 (60 s): tagged script → Chatterbox segments → ASR read-back → trim/normalise → mix (ducking, SFX, music, −16 LUFS) → render → QA gate. Results recorded in `docs/PROJECT_STATUS.md` and `CHANGELOG.md`.
