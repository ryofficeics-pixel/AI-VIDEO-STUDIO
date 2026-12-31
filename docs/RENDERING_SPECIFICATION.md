---
tags: [render]
---
# Rendering specification
| Format | Size | Flag |
|---|---|---|
| landscape 16:9 | 1920×1080 | default |
| portrait 9:16 | 1080×1920 | `--format portrait` |
| square 1:1 | 1080×1080 | `--format square` |
30 fps, H.264 yuv420p, AAC 48 kHz, `+faststart`. Quality: `draft` (fast check) · `standard` · `high` · `max` → givemotion `--quality`. Custom duration: `project.duration` scales narration pacing target; actual length follows narration (reported by QA). Determinism: same storyboard + seed ⇒ same frames (givemotion virtual clock). Partial re-render: `render --scene s3` previews one scene range; full renders reuse cached 1–2 s parts.

## 3D (Blender Cycles)
Workloads: Givemotion = 2D/motion graphics · Blender = characters + 3D sets (`tools/scene3d`) · FFmpeg = assembly, audio, QA.

`tools/scene3d/render.py`: GPU auto-detect (OptiX, CUDA, HIP, oneAPI, Metal) with CPU fallback; persistent data; adaptive sampling + denoise;
frames cached by a content hash of script, set, dialogue and models; interrupted renders resume.

| Quality | Samples | Threshold | Scale |
|---|---|---|---|
| draft | 6 | 0.1 | 50 % |
| standard | 12 | 0.05 | 100 % |
| high | 32 | 0.01 | 100 % |

### Benchmark (2026-12-31, 4 vCPU, no GPU, 9 frames from 3 shots; reference = 128 samples)
| Setting | s/frame | SSIM | PSNR dB |
|---|---|---|---|
| previous (20 samples) | 15.9 | 0.9962 | 48.2 |
| **standard (12, 0.05)** | **10.0** (-37 %) | 0.9952 | 46.7 |
| rejected: fast denoise, no light tree | 7.7 (-52 %) | 0.9900 | 42.8 |

Side-by-side crops showed no visible difference; frame-to-frame change (flicker proxy) 0.797 vs 0.795. Memory and GPU utilisation not measured.

### Free execution (verify limits before relying on them; from third-party summaries, 2026-12)
| Provider | GPU | Limits | From a phone | Use |
|---|---|---|---|---|
| GitHub Actions, public repo | no | standard runners unmetered; ~20 parallel jobs; 6 h/job | yes (browser) | **default**: `.github/workflows/render.yml` |
| Kaggle | yes | ~30 GPU h/week, ~12 h/session | notebook UI | manual fallback, no adapter yet |
| Google Colab free | not guaranteed | undisclosed, idle disconnects | awkward | not used |

### From a phone
1. github.com -> repo -> Actions -> render -> Run workflow (project, quality).
2. Progress: one job per chunk; each logs `frame N`.
3. Failed job: "Re-run failed jobs" (finished frames are reused).
4. Download artifact `video`; QA numbers are on the run summary.
