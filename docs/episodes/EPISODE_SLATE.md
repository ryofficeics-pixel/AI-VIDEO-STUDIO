---
tags: [story, proposal]
status: PROPOSAL — canon needs owner approval
---
# Season 1 slate (proposal) — "The Ring" arc
Season spine: every episode leaves a **coffee-ring clue** (EP01). The Giant's ring pattern slowly turns out to be a **map** of the bench; EP12 reveals Pip has been walking the rings in order. One real physics principle per episode, hook ≤ 3 s, Pip fails once visibly. All motion obeys [[PHYSICS_RULES]].

| EP | Title | Hook (≤3 s) | Principle | Set-piece (niche + adventurous) | Reframing end |
|---|---|---|---|---|---|
| 02 | **The Coin That Refused to Fall** | A coin spins and *won't stop*, whirring louder | gyroscopic precession / Euler's disk | Pip rides a spinning coin as a shield through a tremor | The whirr was the clue: the Giant's own ring-shaped tool is the same disk |
| 03 | **The Bell Too Far** *(built; was “Sing, Mug, Sing”)* | A mug rim hums with nobody there | resonance | Pip wets her fingertip, matches the rim's pitch; a sugar-crystal bridge shatters on cue | The hum came from the bench vibrating at the mug's pitch — Giants' drill |
| 04 | **The Static Stampede** | A herd of dust bunnies charges Pip | triboelectric charge | Pip "charges" a ruler to steer the herd across a ravine | She herds them *into* the vacuum's path — saves them, loses the ruler |
| 05 | **Drop of Daylight** | Total blackout in the Under | refraction (water-drop lens) | Builds a water-drop lens from a dripping pipe to light the way; draws a light-map | The bright spot she follows is a lens she is also standing under |
| 06 | **Hollow vs Solid** | Two tape rolls race down a book; bold claim: "the big one wins" | rolling inertia | Pip bets her scarf on the race; shows with a pencil-ramp experiment | The Giant's roll that "lost" is the one holding the ring |
| 07 | **The Slinky Staircase** | A spring walks down stairs alone | wave propagation | Pip surfs a transverse wave to cross the gap | The spring never moved — only the wave did; so did the "ghost" |
| 08 | **Iron Dust Is Alive** | Filings crawl up a magnet like worms | magnetic field lines | Pip maps invisible field lines and uses them as a road | The road leads to the ring's centre |
| 09 | **Crack!** | A tiny bang from nowhere | supersonic whip crack | Pip snaps her scarf to break a trap (scarf tip > speed of sound at tip) | The bang scared the Giant's cat? No — the dust herd. (Callback EP04) |
| 10 | **The Keystone Problem** | A bridge of matchsticks stands, but missing one piece | arch compression | Pip finds the keystone; the arch holds her *and* the cup | Pulling the keystone out is also how you collapse it — for the finale |
| 11 | **Rainbow Lake** | A lake with colour layers that never mix | density layering | Pip's cap-boat sinks through layers like an elevator | The "ring" is the lake's edge line — it's a density contour |
| 12 | **Pip Draws the Map** | All rings overlap on screen | (synthesis) | Pip lays the rings in order; they form the bench map; X marks the Nook | Home was inside the ring all along |

## Fresh niche seeds (forge them: `node src/cli.js story ideas episodes/ep01-giants-cup 5 <seed>`)
Convection feather-lift from a steaming mug · sawdust dunes and angle of repose · paper wing in a door draught (Bernoulli) · glow tape photoluminescence · double-pendulum chaos with a plumb bob · skateboard-bolt momentum launch.

## Series craft rules (creativity bar)
1. One **impossible-looking** image per episode that is later explained by the principle.
2. Never explain before showing: Pip does, narrator names.
3. Each episode **steals one prop** from a previous episode and gives it a new job (callbacks are story fuel).
4. The ending changes how the *first* shot is read.
5. A new principle per episode (the ledger blocks repeats; the forge excludes used principles).

## Built (status 2026-12-12)
EP01–EP12 are authored with physics modules and tests (`episodes/*`, `test/ep*.test.js`). Principles as built: EP05 refraction · EP06 rotational inertia (replaces “rolling inertia”) · EP07 wave propagation · EP08 magnetic field lines · EP09 conservation of momentum (**replaces** supersonic whip: the speed of sound is ≈ 65 000 u/s in series scale and cannot be shown honestly) · EP10 arch compression (catenary) · EP11 density layering · EP12 coordinate mapping (synthesis). Ring clues: EP01 cup ring · EP02–EP11 one ring each · EP12 shows the cup ring encloses the Nook.
