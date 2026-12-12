---
tags: [roadmap]
---
# Roadmap
- [x] P1 Environment audit + tool evaluation → [[TOOL_EVALUATION]], [[HARDWARE_REQUIREMENTS]]
- [x] P2 Toolchain installed & verified → [[INSTALLATION]]
- [x] P3 Ingest/analysis (palette, OCR boxes)
- [x] P4 Director (heuristic + agent protocol) + storyboard validation
- [x] P5 Scene production (title, screenshot, product, statement, steps, diagram, stat, outro)
- [x] P6 Voice (Kokoro), synthesized music + SFX, ducking, captions
- [x] P7 Render/export (16:9, 9:16, 1:1)
- [x] P8 Local UI
- [x] P9 Demos A/B/C + measurements → see [[TESTING]]
## Next
- Word-level caption alignment via faster-whisper (MIT, ~75 MB) instead of proportional timing.
- Optional local LLM director via Ollama (free, GPU/CPU heavy) behind the same storyboard contract.
- ComfyUI/LTX-Video/Wan hooks for *background* b-roll only when a GPU exists (never for UI).
- Blender (3D device mockups) for hero shots when justified.
- More scene kinds: code window, chart, before/after compare.
