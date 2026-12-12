---
tags: [setup]
---
# Dependencies (pinned)
| Dep | Version | License | Role | Required |
|---|---|---|---|---|
| givemotion | 0.1.8 | MIT | render engine (HTML→MP4), zero deps | yes |
| Chromium/Chrome | any recent (tested 158) | BSD | frame capture | yes |
| ffmpeg | ≥ 6 (tested 6.1.1) | LGPL/GPL build | encode, mix, QA | yes |
| kokoro-onnx | 0.6.1 | MIT | local TTS runtime | yes (voice) |
| Kokoro-82M weights | v1.0 int8 | Apache-2.0 | TTS model | yes (voice) |
| onnxruntime, numpy, soundfile | see `requirements.txt` | MIT/BSD | TTS + synth | yes |
| Tesseract | ≥ 5 | Apache-2.0 | OCR boxes | optional (analysis degrades gracefully) |
| playwright-core | 1.66.0 | Apache-2.0 | website capture (`studio capture`) | optional |
Fonts bundled by givemotion (OFL): Inter, Space Grotesk, Playfair Display, Bebas Neue, JetBrains Mono, Nunito, Caveat.
Rejected: Remotion (source-available, company license), GSAP (restrictive license; givemotion ships its own GSAP-like API). Details: [[TOOL_EVALUATION]].
| three | 0.170.0 | MIT | 3D rendering (WebGL, software in headless Chromium) | required for 3D episodes; used by `src/world/*` |
| chatterbox-tts | 0.1.7 | MIT | primary expressive TTS (weights `ResembleAI/chatterbox` ≈3.1 GB, MIT) — separate `.venv-chatterbox` | optional (voice; Kokoro is the fallback) |
| torch / torchaudio (CPU wheels) | 2.6.0+cpu | BSD-3 | Chatterbox runtime (CPU only, no GPU needed) | with chatterbox |
| transformers, librosa, setuptools<81 | see `requirements-chatterbox.txt` | Apache-2.0 / ISC / MIT | Chatterbox deps; `setuptools<81` is REQUIRED (newer removes `pkg_resources`, which `perth` needs) | with chatterbox |
| faster-whisper (+ tiny.en, 75 MB) | 1.2.1 | MIT | read-back QA of generated voice (WER gate) | with chatterbox |
Notes: Chatterbox embeds an inaudible Perth watermark in its output (documented in [[TTS_ARCHITECTURE]]). Setup: [[SETUP]].
