---
tags: [story, implemented]
---
# Story engine (implemented)
Claude (or a human) writes `episodes/<id>/story.json`; the engine **validates, times, tracks continuity and produces** it. No paid API; no LLM call inside the repo — the writer is the agent session.

## Flow
`story.json` → `studio story check` → `studio story voice` (TTS + `build/timing.json`) → re-check with real timings → render 3D (`episode.html`) → mix → mux → QA → `studio story commit` (writes `canon/continuity.json`).
One command: `node src/cli.js story make episodes/ep01-giants-cup`.

## story.json (schema = what the validator enforces)
`id, title, duration (55–70; narrator lines of the closing explainer card are marked `explainer:true` and exempt from the 4-narrator-line cap; owner 2026-12-13: ≤ 70 s, ~67 s fine when the episode ends on an explainer card), premise, principle{name,fact}, hook{type,t≤3,visual}, cast[], locations[], props{uses,introduces,callbacks}, unresolved[], beats[], lines[], cues[], music, voices`.
- **hook.type** ∈ unexpected-event · strange-object · bold-claim · experiment-gone-wrong · impossible-problem · visual-surprise.
- **beats** are contiguous from 0 to `duration`, in order hook → problem → (investigate) → (complication) → payoff → (twist) → finale; hook, problem, payoff, finale required; hook beat ends ≤ 3.5 s.
- **lines**: `{id, who: pip|narrator, t, text}`; no overlaps (real TTS durations used once `build/timing.json` exists).
- **cues**: `whoosh|tick|pop|impact|shimmer` at time `t` (+`gain`).

## Hook validator rules (code: `src/story/validate.js`, tests: `test/story.test.js`)
Fails when: hook event later than 3 s · first line is a greeting/self-intro (hi, welcome, my name…, "I'm Pip") · narrator speaks before 3 s · > 4 narrator lines · < 6 character lines · speaker not in approved cast · principle never named in dialogue · line overlaps/overruns · unknown prop/location · same hook type as one of the last 3 episodes · duplicate title.
**What it can't judge:** whether the hook is *actually* gripping or funny. That is a creative review ([[QUALITY_STANDARDS]]); the validator only blocks the known failure modes.

## Writing rules (Creative Director)
One idea (the principle) · ask a question in the hook · Pip fails once visibly before she succeeds · the narrator names the principle, Pip *demonstrates* it · end on a beat that reframes (not a recap) · vary hook types. See [[EPISODE_STRUCTURE]], [[CONTINUITY_GUIDE]], [[characters/PIXEL_PIP]].

## Premise forge (`src/story/ideas.js`)
`node src/cli.js story ideas <episode-dir> [n] [seed]` → deterministic niche seeds: ONE real principle × Benchlands phenomenon × want × first failure × twist × hook type; principles already in the ledger are excluded. Seeds are proposals; the writer develops them. See [[EPISODE_SLATE]] (season arc proposal).

## Voice direction
Per-line `speed` and `pitch` (semitones, tempo-preserving) colour delivery; punctuation drives Kokoro prosody (ellipses = pauses, CAPS = stress). `dur` (measured TTS seconds) is written back into `story.json` by `story voice`. Voices (EP01): Pip `af_heart` (owner choice), narrator `bf_emma` (proposal, unheard).
