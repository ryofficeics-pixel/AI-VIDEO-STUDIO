---
tags: [character, proposal]
status: proposal v0.1 — look NOT yet approved
---
# Pixel Pip
Turnaround + 7 expressions (real 3D render, `demos/pip-turnaround`): ![turnaround](../assets/pip-turnaround-v0.1.png)

## Identity
- **Role:** sole hero; a tiny curious tinkerer-explorer of the [[UNIVERSE_BIBLE|Benchlands]]. Name = "pixel" (the glowing antenna cube) + "pip" (seed-small, tiny but plucky).
- **Personality:** endlessly curious, brave in small bursts, talks to himself and to objects, learns by trying. Never cruel; failure is funny, never shameful.
- **Strength:** observation, improvisation. **Weakness:** impatience, pushes the button first. **Fear:** being stepped on / unseen by the Giants; the dark under the bench. **Motivation:** find out *how it works*.
- **Voice (proposal):** light, quick, warm, slightly breathy; short sentences, trailing "ohhh" when he understands. Not chosen yet → [[VOICE_GUIDE]].
- **Antenna pixel = mood light** (signature, drives story beats): yellow curious · white shock · orange worry · mint determined · blue sad · pink mischief.

## Locked proportions (units; height 1.62 incl. head, antenna extra ≈0.45)
Head = ellipsoid 1.0 × 0.88 × 0.95 (r 0.5), ~55% of body height (chibi). Torso bean r 0.21. Arms/legs stubby capsules r 0.055/0.065. Boots oversized (1.2 × 0.6 × 1.5 sphere). Eyes r 0.13 stretched 1:1.2, pupils r 0.075, two highlights. No visible nose; mouth = smile arc or open ellipse.
World scale: Pip ≈ 7 mm tall (1 cm ≈ 1.9 units) → a pencil is ≈ his height in diameter.

## Palette (HEX, canon candidates)
Body `#2EC4B6` · belly `#BFF3EA` · eyes `#FFFFFF` / pupils `#1B1F3B` · outline `#14213D` · scarf `#FF4F81` + pixel `#FFD23F` · antenna `#FFD23F` · cheeks `#FF8FA3` · boots `#3A3F6B` · mouth `#7A1F3D`.

## Costume
Pixel-checker scarf (always worn), boots. No logos, no text. No outfit changes in canon v1.

## Motion
Stand: weight shifts, antenna sways. Walk: short fast steps, scarf tail trails. Run: leans, arms back. Signature gestures: **head-tilt + antenna flick** when curious; **pixel-pop** (antenna flashes white) on discovery; **tiptoe-lean** when sneaking; **double-take**. Face driven by `setFace()`/`updateFace()` (open, smile, brow, eyeOpen, look, glow, tipColor).

## Identity lock rules
1. Only `src/world/pip.js` defines Pip; no per-episode redesign. 2. Palette/proportion change = version bump + owner approval. 3. QA: character-identity check compares rendered silhouette/colour against the turnaround (planned, [[QUALITY_STANDARDS]]).

## Known flaws in v0.1
Eyes slightly wall-eyed from some angles; hands are spheres (no fingers); rig is a procedural node hierarchy (not skinned glTF); no lip-shape set beyond open/close.
Relationships: none yet (sole cast). Chemistry comes from objects/creatures he talks to (see [[UNIVERSE_BIBLE]]).
