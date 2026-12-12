---
tags: [testing]
---
# Demo results
## roblox-trending (first video, 2026-12-12)
Source: user's phone screenshot of a "roblox shorts" search (kept local, not committed). Only facts visible in it are stated; "most-viewed" = most-viewed *in that screenshot* (3.4M, Cora Roblox), not globally verified.
| Metric | Result |
|---|---|
| Format / length | 1080×1920, 30 fps, H.264 + AAC, 57.9 s |
| Render time | 104 s (4 vCPU, no GPU), 10 scenes, quality `standard`, motion blur auto |
| Peak RSS (largest child) | ~311 MB |
| Voice generation | 14 s (Kokoro int8 CPU) |
| Loudness / peak | −16.0 LUFS / −2.5 dBTP |
| A/V duration delta | 47 ms |
| `givemotion check` | 0 errors, 2 warnings (caption text carried across a hold) |
| Black frames | none |
Caption sync is proportional-by-characters (not word-aligned) — see [[AUDIO_AND_VOICE]].
Demos A/B/C: assets for A generated (`demos/a-app-presentation/assets`), storyboards pending.
