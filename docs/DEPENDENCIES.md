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
| supertonic | 1.3.1 | MIT | Indonesian TTS runtime (`tools/tts_id.py`) | optional |
| Supertonic 3 weights | v3 | OpenRAIL-M (commercial OK; disclose AI voice, use restrictions) | Indonesian voice | optional |
| bpy (Blender as a module) | 5.1.2 | GPL-3.0 (tool only; rendered images are yours) | Cycles evidence plates (`demos/evidence-noir-ep01/cycles/`) | optional; plates are committed |
| MPFB2 + MakeHuman asset packs | git main (2026-12) | code GPL-3.0; system assets CC0 (check faceunits/visemes packs before release) | WIP test only (`demos/kb-scene10`) | no |
| TripoSG (weights + code) | 1.5B, 2026-12 | MIT (flashvdm folder excluded) | image -> 3D character mesh (`tools/image3d`) | no |
| Tesseract | ≥ 5 | Apache-2.0 | OCR boxes | optional (analysis degrades gracefully) |
| playwright-core | 1.66.0 | Apache-2.0 | website capture (`studio capture`) | optional |
Fonts bundled by givemotion (OFL): Inter, Space Grotesk, Playfair Display, Bebas Neue, JetBrains Mono, Nunito, Caveat.
Rejected: Remotion (source-available, company license), GSAP (restrictive license; givemotion ships its own GSAP-like API). Details: [[TOOL_EVALUATION]].

3D CI render pins `bpy==5.1.2` (GPL-3.0, `tools/scene3d/requirements.txt`) and `supertonic==1.3.1`; GitHub Actions used on the free public-repo tier.

Optional, owner-requested: Google Drive API (free) for `tools/drive_upload.py`; credentials live only in GitHub Actions secrets. Stdlib only.

`blender_cli/` only: Blender 4.2 LTS+ (GPL-3.0, tool), MPFB2 2.0.18+ (GPL-3.0), MakeHuman asset packs `makehuman_system_assets_cc0`, `faceunits01`, `visemes02` (system assets CC0; check the two face packs' licence before release). Downloaded by `kb_cli install-assets`; not committed.

## Optional local 2D->3D (`blender_cli/local3d.py`)
Downloaded into `blender_cli/local/`: TripoSG (MIT, code + weights), PyTorch CUDA (BSD), diffusers / transformers / peft (Apache-2.0), mediapipe (Apache-2.0), OpenCV (Apache-2.0), Pillow (HPND).
