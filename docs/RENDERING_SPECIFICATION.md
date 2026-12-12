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
