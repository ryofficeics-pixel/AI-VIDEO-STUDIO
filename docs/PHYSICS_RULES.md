# Physics & Visual-Error Rules (owner mandate — hard rules)

Owner: "Hard rules that no visual error is allowed. Clipping is a crime. Every scene must respect the laws of physics as a bible."
No episode ships, and no commit claims "done", while any rule below is violated.

## Rules
1. **No clipping.** No two solid objects (Pip, props, cup, ruler, pencil, floor, walls, scarf vs. solids) may interpenetrate in any frame. Pip stands *on* surfaces, never in/under them.
2. **No teleporting.** Position is continuous. Pip max speed 30 u/s (run ≈ 6–10 u/s).
3. **One gravity.** World gravity `G = 40 u/s²` (series constant, cinematic-scaled; `path.js` exports it). Every free-fall / jump / bounce is a parabola with acceleration −G: hop of duration T has apex `G·T²/8`. No sine/ease arcs for flight.
4. **Falls accelerate; impacts transfer.** Dropped objects fall with ½Gt²; bounces lose energy (restitution ≤ 0.15 for ceramic, ≤ 0.3 soft). No bounce without a prior fall.
5. **Levers/constraints are real.** Lever tilt follows geometry (`asin(h/arm)`); lift ratio follows arm lengths; effort must be applied *at* the effort end, load only moves when a force acts. Tethers (scarf) never exceed their length.
6. **Support & balance.** Objects at rest are supported; nothing floats. Pip's feet touch the surface she is standing on.
7. **Externally driven motion must have a visible agent** (e.g. the Giant's hand/shadow lifts the cup). No unexplained motion.
8. **Scale consistency.** Shadows, contact, relative sizes stay consistent within an episode (1 u ≈ 0.53 cm).

## Enforcement (mandatory before render)
- Each episode keeps its scripted motion in a pure module (`episodes/<ep>/path.js`) and a test (`test/<ep>-path.test.js`) covering: collisions (pencil/ruler/cup base), tether length, lever lift, no-teleport, airborne acceleration = −G.
- `npm test` must pass. Then check stills (`givemotion still`) at every contact moment; look for intersections the math can't see (limbs, scarf, floor).
- A new motion without a test is a violation. Fix, don't report.

## Known gaps (not yet automated)
- Limb/scarf-vs-solid intersection is only spot-checked by eye on stills, not by geometry test.
- Giant-hand lifts (cup, t 44.8–49.5) are eased kinematics, not physical; allowed under rule 7.
