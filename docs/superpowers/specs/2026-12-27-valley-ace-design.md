# Valley Ace — mobile air-combat game (design)

## Intent
Turn the `demos/dogfight` video into a playable game in the style of arcade air-combat games. Original name, jets, music.

## Goals
- One polished mission, about 5 minutes: clouds → ocean → forest → canyon → snow → finale. 1 player vs 3 aces.
- Same dramatic look and sound: damage on jets, multi-stage explosions, camera shake.
- Phone, landscape, touch. 30 fps minimum on a mid-range phone, 60 where possible.

## Non-goals
Multiplayer, multiple missions, jet unlocks, story cutscenes, app-store packaging.

## Anti-goals
Unplayable frame rate; fiddly controls; any copied name, art or music from an existing game.

## Approaches
| | Trade-off |
|---|---|
| **A: polished single mission (picked by the user)** | cinematic; limited replay |
| B: open arena, endless waves | replay; less cinematic |
| C: on-rails shooter | easiest; least like the genre |

## Design (builder's proposals until approved)
**Flight:** arcade model, auto-level, assisted terrain avoidance off; hitting ground or water kills. The mission corridor runs forward; turning back triggers a warning and auto-turn.

**Controls:** left thumb virtual stick (pitch, roll/turn); right side: gun (hold), missile, flare, throttle up/down. Optional tilt steering. Pause button. Gentle aim assist on guns.

**Views:** third-person chase (default), cockpit HUD toggle.

**Combat:** guns (heat limit), 8 missiles with lock-on (hold target in reticle 1.2 s), 4 flare charges. Incoming-missile warning; break it with flares or a hard turn. Player health 100; bandits each take a missile hit or sustained guns.

**Enemy AI:** states pursue / evade / reposition. One ace per zone gets aggressive (ocean, canyon, snow); finale is the last survivor in the climb. Difficulty: Normal and Hard.

**HUD:** radar, target box and lock ring, off-screen arrows, speed, altitude, health, ammo, objective text.

**Flow:** title (tap to start, unlocks audio) → mission → win/lose with time, hits, grade → retry.

**Audio:** WebAudio; engine, wind, guns, lock tones, explosions synthesised; music loop rendered from the existing score.

**Tech:** `games/valley-ace/`, three.js + Vite, plain ESM, no other runtime dependency. Reuses terrain, trees, jet and effect code from the demo, split into modules.

**Performance:** terrain and trees streamed around the player with distance levels; precomputed shadows; render scale adapts to frame time; bloom at quarter resolution, off on low tier; no antialias on low tier.

**Testing:** unit tests for flight, lock, damage, AI states (`node --test`); headless Chromium touch-emulation screenshots and a bot playthrough to win and lose. Frame rate and control feel can only be judged on a real phone.

**Delivery:** code on branch `claude/nifty-hopper-hufvnu`. Playable link needs hosting (Vercel proposed), only with the user's yes.

## Milestones
1. Flyable world on phone (first playtest)
2. Combat and AI
3. HUD, flow, audio, polish

## Left to the builder
Numbers (speeds, damage, timings), module layout, HUD styling.
