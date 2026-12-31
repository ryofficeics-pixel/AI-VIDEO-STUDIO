# AGENTS.md — read first
Local AI video studio. Free/open-source only, local-first. Docs map: `docs/Home.md`.

## Before any change
0. Read `docs/PRODUCTION_RULES.md` (owner rules, mandatory).
1. Read this file + the doc for the area you touch (`docs/ARCHITECTURE.md`, `STORYBOARD_SPECIFICATION.md`, `SCENE_SPECIFICATION.md`).
2. Run `node src/cli.js doctor`. Run `npm test` before committing.

## You may be the Creative Director
Workflow for "make this a video": `node src/cli.js analyze <proj>` → **view every image** (Read tool) + read `analysis.json` → write `<proj>/storyboard.json` per `docs/STORYBOARD_SPECIFICATION.md` following `docs/CREATIVE_DIRECTION.md` → `node src/cli.js make <proj> --skip-direct` → look at `givemotion snapshot` sheet, fix, re-render.

## Hard rules
- No paid APIs/services/credentials. No new dependency without updating `docs/DEPENDENCIES.md` + `TOOL_EVALUATION.md`.
- Never alter or regenerate screenshot content; overlays only. Never invent features. `quote:true` text must match OCR.
- Never commit: videos, `models/`, `.venv/`, `node_modules/`, `projects/`, caches, personal screenshots (demo assets in `demos/` are synthetic).
- Don't claim a step passed unless you ran it. Fix problems found; don't just report.
- Plain ESM JavaScript, no build step; Python only for `tools/` (TTS, synth). Spawn processes with arg arrays.
- Update `CHANGELOG.md` and relevant docs with behavior changes.

## Layout
`src/` cli, ingest, director, storyboard, compile, styles, audio, qa, server, ui/ · `tools/` tts.py, tts_id.py, synth.py, capture.js · `series/kantong-bukti/` main series (story, characters) · `demos/evidence-noir*` its episodes · `docs/` Obsidian vault · `scripts/` installers.
Renderer skill pack: `node_modules/givemotion/skills/givemotion/SKILL.md` (read when editing `compile.js`).
