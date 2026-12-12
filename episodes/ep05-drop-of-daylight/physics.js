// EP05 (pure): water drops fall from a pipe (free fall, accel −G) onto a clear lid; the pooled drop is a plano-convex lens.
// Parallel lamp rays (from above) focus at f = R/(n−1) below the lid (thin plano-convex lens, n=1.33). Each drop adds volume → curvature radius R shrinks.
import { G, fall, fallTime } from '../../src/world/sim.js';
export const LENS_R = 1.6;
export const N_WATER = 1.33, PIPE_Y = 12, PIPE_X = -6.5, LID_Y = 4.3, LID_BOTTOM = 4.0, FLOOR_Y = 0, DROP_R = 0.35, AP = 1.6;
export const DROPS = [3, 6, 9, 12, 15]; // release times (s)
export const FALL_T = fallTime(PIPE_Y - 0.9 - LID_Y);
export const landT = (i) => DROPS[i] + FALL_T;
// drop i (position of the falling drop; sits on the lid after landing and merges into the pool)
export const dropY = (i, t) => (t < DROPS[i] ? PIPE_Y - 0.9 : t < landT(i) ? LID_Y + fall(PIPE_Y - 0.9 - LID_Y, t - DROPS[i]) : null);
export const pool = (t) => { let n = 0; for (let i = 0; i < DROPS.length; i++) if (t >= landT(i)) n = i + 1; return n; };
// curvature radius of the pool after n drops: starts flat (R=∞ before first), 6, 3.6, 2.4, 1.8, 1.33(=f 4.0 → focus at floor)
export const R_OF = [Infinity, 6, 3.6, 2.4, 1.8, 1.33];
export const focal = (n) => (Number.isFinite(R_OF[n]) ? R_OF[n] / (N_WATER - 1) : Infinity);   // distance below the lens
// beam from the lamp: radius at depth z below lens (z measured from lens): blur = AP·|1 − z/f| (marginal ray), min 0.12 (diffraction/finite lamp)
export const spotRadius = (n, t) => { const f = focal(n), z = LID_BOTTOM - FLOOR_Y; return Number.isFinite(f) ? Math.max(0.35, AP * Math.abs(1 - z / f)) : AP; };
export const brightness = (n) => { const r = spotRadius(n); return Math.min(1, (AP * AP) / (r * r) / 6); };
export const settle = (t) => { const n = pool(t), f = focal(n), z = LID_BOTTOM; return { n, f, spotR: spotRadius(n), bright: brightness(n) }; };
