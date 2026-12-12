---
tags: [setup, hardware]
---
# Hardware requirements
**Audited build machine:** Linux x86_64 VM, 4 vCPU, 15 GiB RAM, 60 GiB free, **no GPU**, Python 3.13, Node 22, ffmpeg 6.1.1, Chromium 158 headless.
| Feature | Minimum | Notes |
|---|---|---|
| Whole pipeline (no generative AI) | 4 cores, 8 GB RAM, 2 GB disk | proven on the audit machine |
| Kokoro TTS | CPU | ~0.8× real-time on 4 vCPU |
| Rendering | CPU | cost ∝ frames × complexity; WebGL scenes are slow without GPU |
| Generative video (LTX/Wan) | NVIDIA GPU ≥ 8–12 GB VRAM | **not available here → not installed, not claimed** |
| Image gen (FLUX/SD) | GPU ≥ 8 GB VRAM (quantized) | same |
Free software ≠ free compute: rendering and TTS use your CPU and electricity. Long renders: use `--quality draft` first. Alternatives when too heavy: lower fps/resolution, fewer scenes, skip generative assets (default).
