// EP02 coin physics (pure). Thin disc radius R, thickness TH, lying on the floor; φ = angle of the disc plane above the floor (90° = upright).
import { G, S, seg, bounceY } from '../../src/world/sim.js';
export const R = 4, TH = 0.6, CX = 0, CZ = 0;
export const T_SPIN0 = 0, T_FALL = 47.0;                         // coin released spinning at t=0; falls flat at T_FALL (Euler-disk style finite-time end)
// Euler's-disk model: tilt grows toward flat as spin energy drains; precession rate diverges as (tf - t)^(-1/6) (Moffatt).
export const tilt = (t) => t >= T_FALL ? 0 : (Math.PI / 2 - 0.05) - (Math.PI / 2 - 0.05 - 0.0) * Math.pow(1 - (T_FALL - t) / T_FALL, 3.2) * 1.0; // φ: ≈90° → 0
export const precRate = (t) => 1.1 * Math.pow(T_FALL / Math.max(0.15, T_FALL - t), 1 / 6);   // rad/s about the vertical
export const precAz = (() => { const dt = 1 / 120, N = Math.ceil(T_FALL * 120), a = new Float64Array(N + 2); for (let i = 1; i <= N + 1; i++) a[i] = a[i - 1] + precRate(Math.min(T_FALL, (i - 1) * dt)) * dt; return (t) => a[Math.min(N + 1, Math.round(Math.max(0, t) / dt))] ?? a[N + 1]; })();
export const spinAngle = (t) => 60 * (t - 0.02 * t * t / 2) ; // face-mark rotation (rad), decaying rate
// disc centre height so the lowest rim point touches the floor exactly (no sinking, no floating)
export const centerY = (phi) => R * Math.sin(phi) + (TH / 2) * Math.cos(phi);
// Second (still) coin leaning upright; toppled by the tremor at T_TREMOR. φ'' = (3G/(4R)) sinφ·(k) about the bottom edge (slab pivoting): integrate once.
export const T_TREMOR = 27.0;
export const toppleTable = (() => { const dt = 1 / 240, out = [Math.PI / 2 - 0.02]; let w = 0.35, ph = out[0]; while (ph > 0.001 && out.length < 4000) { const a = (3 * G / (4 * R)) * Math.sin(ph) * 0.9; w += a * dt; ph = Math.max(0, ph - w * dt); out.push(ph); } return { dt, out }; })();
export const topplePhi = (t) => { if (t < T_TREMOR) return Math.PI / 2 - 0.02; const i = Math.round((t - T_TREMOR) / toppleTable.dt); return i >= toppleTable.out.length ? 0 : toppleTable.out[i]; };
export const toppleDone = () => T_TREMOR + toppleTable.out.length * toppleTable.dt;
export { bounceY, seg, S };
