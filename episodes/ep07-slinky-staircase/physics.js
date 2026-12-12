// EP07 (pure): a transverse pulse on a beaded spring. Each bead only moves vertically: y_i(t) = −A · p((t − t_i)/τ), t_i = t_launch + τ + i·SP/V (pulse speed V constant);
// p(u) = sin²(πu/2) on 0≤u≤2 (smooth, compact, zero velocity at both ends). The far end is an impedance-matched rubber damper: no reflection.
// Marbles are dropped on bead 0: free fall (accel −G), perfectly inelastic (putty) → they ride the bead. Pip surfs the trough: hop i→i+1 between trough times.
import { G, fall, fallTime } from '../../src/world/sim.js';
export const NB = 11, SP = 3, X0 = -15, V = 4, TAU = 0.6, A = 1.0, BASE = 2.7, BEAD_H = 0.6, BEAD_R = 1.3, MR = 0.5, DROP_H = 8;
export const beadX = (i) => X0 + i * SP;
export const LAUNCH = [1.0, 26.0];                         // marble impact times
export const tI = (k, i) => LAUNCH[k] + TAU + (i * SP) / V; // trough time of bead i for pulse k
const p = (u) => (u <= 0 || u >= 2 ? 0 : Math.sin((Math.PI * u) / 2) ** 2);
export const dip = (i, t) => A * LAUNCH.reduce((s, _, k) => s + p((t - tI(k, i)) / TAU + 1), 0);   // downward displacement
export const beadY0 = (i, t) => BASE - dip(i, t);          // collider bottom
export const beadTop = (i, t) => beadY0(i, t) + BEAD_H;
export const HOP_T = SP / V;                                // time between troughs of neighbouring beads
// marbles: marble k lands on stack of k marbles on bead 0
export const marbleY = (k, t) => { const tl = LAUNCH[k], hRest = beadTop(0, t) + MR + 2 * MR * k, tFall = fallTime(DROP_H); const rest = beadTop(0, tl) + MR + 2 * MR * k;
  if (t >= tl) return beadTop(0, t) + MR + 2 * MR * k; if (t < tl - tFall) return rest + DROP_H; return rest + fall(DROP_H, t - (tl - tFall)); };
