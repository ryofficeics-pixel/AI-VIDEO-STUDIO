---
tags: [voice, guide]
---
# Voice guide

## Persona (series voice)
Narrator/teacher: warm, cheerful, encouraging, patient — a kind classroom teacher who loves wonders. Pip: bright, excitable, quick to panic, quick to delight. Writing carries the personality ("Behold…", gentle questions, celebratory beats); delivery carries the emotion.
**Accent:** the voice identity = `voices/narrator_ref.wav` (+ seed). To get an Asian-inspired teacher voice, drop in a *licensed* reference recording (≥ 8 s, clean, one speaker, warm) and run `story voice <ep> --force`. Do not clone a real person without their permission.

## Emotion-tagged script format (in `story.json` → `lines[].text`)
Line fields: `emotion` (default for the line), `intensity` 0–1, `pace` (multiplier), `pauseBefore`, `pauseAfter` (s).
Inline: `[excited]`, `[whisper 0.8]` (emotion + intensity until `[/]` or the next tag), `[pause 0.4]`, `*word*` (emphasis → CAPS stress on words ≥ 4 letters).
Emotions: `neutral warm excited surprise suspense whisper laugh sad urgent dramatic`.
```json
{ "id":"l13","who":"pip","t":40.6,"emotion":"excited","intensity":0.9,
  "text":"[excited 1]Yes! [laugh 0.8]Ha ha! [excited 1]I'm *free!*" }
```
Each tagged span becomes its own take (own exaggeration / pace / temperature), joined with a breath. `config/voice.json` maps emotion × intensity → engine parameters (edit presets there; changed presets re-render only affected segments).

## Craft rules for "not a robotic reader"
1. Never one emotion per line — change on punctuation beats (`Wait... [suspense]was that a footstep?`).
2. Use pauses (`[pause 0.3]`) before reveals; ellipses for hesitation; `!` for surprise.
3. Whisper only for 1–2 words (long whispers degrade).
4. Short interjections (≤ 2 words) are the riskiest — give them a neighbour word ("Oh no, no!").
5. Keep exaggeration ≤ 1.0; theatrical comes from pace + pauses + pitch, not from maximum exaggeration.

## Workflow
```
node src/cli.js story voice episodes/ep03-bell-too-far                 # all lines (cached by segment)
node src/cli.js story voice episodes/ep03-bell-too-far --only l07,l09  # redo single lines
node src/cli.js story voice episodes/ep03-bell-too-far --force         # redo everything (e.g. new reference clip)
node src/cli.js story voice episodes/ep03-bell-too-far --engine kokoro # fallback / quick draft
.venv-chatterbox/bin/python tools/voice_qa.py episodes/ep03-bell-too-far/build/timing.json
```
Sync: each line is placed at its authored `t`; the validator uses measured durations (no overlaps); captions come from the same timing (no double captions, see `src/story/captions.js`).

## Limitations / fallback
CPU generation is slow (RTF 4–8). If Chatterbox is absent or fails, `engine: auto` falls back to Kokoro (less dynamic but reliable). Perth watermark is embedded by Chatterbox. Laughs are spoken ("ha ha") — no true non-verbal laugh synthesis in this version.
