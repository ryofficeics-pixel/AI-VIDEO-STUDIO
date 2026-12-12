---
tags: [character, proposal]
status: proposal v0.2 (pale pink, cuter, girl) — look NOT yet approved
---
# Pixel Pip
Turnaround + 7 expressions (real 3D render, `demos/pip-turnaround`): ![turnaround](../assets/pip-turnaround-v0.2.png)

## Identity
- **Role:** sole hero; a tiny curious tinkerer-explorer of the [[UNIVERSE_BIBLE|Benchlands]]. Name = "pixel" (the glowing antenna cube) + "pip" (seed-small, tiny but plucky).
- **Personality:** endlessly curious, brave in small bursts, talks to himself and to objects, learns by trying. Never cruel; failure is funny, never shameful.
- **Strength:** observation, improvisation. **Weakness:** impatience, pushes the button first. **Fear:** being stepped on / unseen by the Giants; the dark under the bench. **Motivation:** find out *how it works*.
- **Gender/voice:** girl (owner, 2026-12-12). Placeholder = Kokoro `af_sky`, to be auditioned. Light, quick, warm; short sentences, trailing "ohhh" when she understands. Not chosen yet → [[VOICE_GUIDE]].
- **Antenna pixel = mood light** (signature, drives story beats): yellow curious · white shock · orange worry · mint determined · blue sad · pink mischief.

## Locked proportions (units; height 1.62 incl. head, antenna extra ≈0.45)
Head = ellipsoid 1.0 × 0.88 × 0.95 (r 0.5), ~55% of body height (chibi). Torso bean r 0.21. Arms/legs stubby capsules r 0.055/0.065. Boots oversized (1.2 × 0.6 × 1.5 sphere). Eyes r 0.13 stretched 1:1.2, pupils r 0.075, two highlights. No visible nose; mouth = smile arc or open ellipse.
World scale: Pip ≈ 7 mm tall (1 cm ≈ 1.9 units) → a pencil is ≈ his height in diameter.

## Palette (v0.2, HEX, canon candidates)
Body pale pink `#FFC0D4` · belly `#FFF1F6` · eyes `#FFFFFF` / pupils `#3B2342` · outline plum `#7A3B66` · scarf mint `#7FD8C8` + pixel `#FFE27A` · antenna `#FFE27A` · cheeks `#FF8FB0` · boots lavender `#9A86C9` · mouth `#B23A5E`.
v0.2 changes (owner feedback "not cute enough, pale pink, girl"): bigger head (1.1×0.92), bigger eyes with double highlights + lashes, tiny mouth, big blush, smaller body, soft plum outline, soft self-light.

## Costume
Pixel-checker scarf (always worn), boots. No logos, no text. No outfit changes in canon v1.

## Motion
Stand: weight shifts, antenna sways. Walk: short fast steps, scarf tail trails. Run: leans, arms back. Signature gestures: **head-tilt + antenna flick** when curious; **pixel-pop** (antenna flashes white) on discovery; **tiptoe-lean** when sneaking; **double-take**. Face driven by `setFace()`/`updateFace()` (open, smile, brow, eyeOpen, look, glow, tipColor).

## Identity lock rules
1. Only `src/world/pip.js` defines Pip; no per-episode redesign. 2. Palette/proportion change = version bump + owner approval. 3. QA: character-identity check compares rendered silhouette/colour against the turnaround (planned, [[QUALITY_STANDARDS]]).

## Known flaws in v0.1
Eyes slightly wall-eyed from some angles; hands are spheres (no fingers); rig is a procedural node hierarchy (not skinned glTF); no lip-shape set beyond open/close.
Relationships: none yet (sole cast). Chemistry comes from objects/creatures he talks to (see [[UNIVERSE_BIBLE]]).
