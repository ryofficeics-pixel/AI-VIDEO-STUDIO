# Decision log
| Date | Decision | By | Why |
|---|---|---|---|
| 2026-12-12 | Retire Max/Luna/Bob (MICRO BUILD); sole hero **Pixel Pip** | owner | creative reset |
| 2026-12-12 | Episode length **60 s** (overrides 45 s brief and old 25 s canon) | owner | |
| 2026-12-12 | Universe name **The Benchlands** | owner | |
| 2026-12-12 | 3D stack = **Three.js (MIT) rendered by givemotion in headless Chromium** (CPU software WebGL) | agent (delegated) | Measured: 1080×1920, PCF shadows, 5–6 fps → 60 s ≈ 5–6 min raw. Reuses working pipeline, deterministic virtual clock, no GPU. Blender rejected as primary: GPL tool, hours/episode on 4 CPU cores; assets can still be exported later. |
| 2026-12-12 | Add "fiction mode" to AGENTS.md (screenshot rules apply to screenshot mode only) | owner ("revise all files") | |
| 2026-12-12 | Pip = girl, pale pink, cuter (look v0.2); voice placeholders Kokoro af_sky (Pip) / af_heart (narrator) pending audition | owner + agent | feedback |
| open | Pip look v0.1, voice identity | owner | needs approval |

## 2026-12-12 — Physics bible (owner mandate)
Hard rule: no visual error/clipping; all scenes obey physics. Series gravity G=40 u/s². Rules + enforcement in `docs/PHYSICS_RULES.md`. EP01 motion re-authored to be ballistic; tests added.
