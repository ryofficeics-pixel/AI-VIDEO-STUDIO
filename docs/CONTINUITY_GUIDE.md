# Continuity
Source of truth: `canon/continuity.json` — characters, locations, props, episodes (id, title, hook type, principle, props), gags, open threads. `studio story commit` appends an episode only if it validates, and registers introduced props and open threads.
- **Props:** a prop must exist in the ledger or be `introduces`d. Callbacks (`props.callbacks`) are a prop seen before — EP01 calls back to the ruler/pencil world of the intro.
- **Threads:** unresolved gags go in `unresolved`; later episodes should pay them off (EP01 thread: *the Giant keeps putting things down on Pip*).
- **Scale lock:** 1 cm ≈ 1.9 units; Pip ≈ 1.7 units tall; espresso cup = r 7.5, h 8 (≈ 4.5 Pip-heights); Mug Canyon landmark is a separate, bigger mug (r 12, h 18). Never change an object's size without showing why.
- **Giants:** never seen; only shadows, tremors and objects arriving.
Known limit: the ledger checks names, not visuals; visual consistency relies on shared code (`src/world/*`).
