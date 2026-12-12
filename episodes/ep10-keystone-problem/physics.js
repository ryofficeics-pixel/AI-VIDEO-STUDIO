// EP10 (pure): a catenary arch. A hanging chain is in pure tension; flip it and you get a line of pure compression (Hooke/Heyman). If the arch's
// centre-line IS the inverted catenary y_c(x) = Y0 + H − a(cosh(x/a) − 1), the thrust line coincides with the centre-line → every joint stays in compression.
// The keystone is thrown by Pip on a ballistic parabola (accel −G) and lands on the centering (scaffold), which is then pulled out sideways.
import { G } from '../../src/world/sim.js';
export const Y0 = 4, H = 6, HALF = 12, THK = 1.4, KEY_HW = 1.0, Z = 5, PIER_X = 13;
function solveA() { let lo = 1, hi = 200; for (let i = 0; i < 80; i++) { const m = (lo + hi) / 2; if (m * (Math.cosh(HALF / m) - 1) > H) lo = m; else hi = m; } return (lo + hi) / 2; }
export const A = solveA();
export const yc = (x) => Y0 + H - A * (Math.cosh(x / A) - 1);                // centre-line (= thrust line)
export const slope = (x) => -Math.sinh(x / A);
export const top = (x) => yc(x) + (THK / 2) * Math.sqrt(1 + slope(x) ** 2);    // upper surface (normal offset)
export const bottom = (x) => yc(x) - (THK / 2) * Math.sqrt(1 + slope(x) ** 2);
export const CROWN = yc(0), SCAF_HW = KEY_HW + 0.2, SCAF_TOP = bottom(SCAF_HW), PIER_TOP = top(HALF);   // scaffold touches the intrados at the crown
// keystone hoist: Pip hauls it up on a rope over a gantry beam (lift in front of the arch, trolley along the beam, then lowered into the gap at paying-out speed).
// Smooth-step profiles keep |a| small; the keystone is only ever moved by the rope (no free fall).
const ss = (u) => { u = Math.min(1, Math.max(0, u)); return u * u * (3 - 2 * u); };
export const HOIST = { lift: [6, 10], trolley: [10, 12.5], lower: [12.5, 16], zFront: Z + 8, yHigh: 14 };
export const KEY_SEAT = SCAF_TOP + THK / 2;
export const keyPos = (t) => { const { lift, trolley, lower, zFront, yHigh } = HOIST, y0 = THK / 2;
  const y = t < lower[0] ? y0 + (yHigh - y0) * ss((t - lift[0]) / (lift[1] - lift[0])) : yHigh + (KEY_SEAT - yHigh) * ss((t - lower[0]) / (lower[1] - lower[0]));
  const z = zFront + (Z - zFront) * ss((t - trolley[0]) / (trolley[1] - trolley[0])); return { x: 0, y, z, moving: t > lift[0] && t < lower[1] }; };
export const SCAF_PULL = [19, 24];                                              // scaffold slides out along +z while Pip pulls the rope
export const scafZ = (t) => { const u = Math.min(1, Math.max(0, (t - SCAF_PULL[0]) / (SCAF_PULL[1] - SCAF_PULL[0]))); return Z + 30 * u * u * (3 - 2 * u); };
// statics: thrust-line offset inside the ring at x (0 = on the centre-line); safe if |offset| ≤ THK/2 (middle-third rule: ≤ THK/6 for no tension at all)
export const thrustOffset = (x) => 0;
