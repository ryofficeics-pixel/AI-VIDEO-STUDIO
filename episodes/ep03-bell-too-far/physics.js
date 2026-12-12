// EP03 resonance model (pure): bob hangs on a thread of length L; Pip pulls a side-thread toward −x. Damped pendulum ODE, RK4 @240 Hz.
import { G } from '../../src/world/sim.js';
export const L = 7, PIVOT = { x: 0, y: 10, z: 0 }, BELL_X = 7.5, BOB_R = 1.5, ZETA = 0.015, PULL = 3.7;  // PULL = horizontal accel (u/s²) while she pulls
export const W0 = Math.sqrt(G / L), PERIOD = 2 * Math.PI / W0;
// pull policy over time: random (bad timing) | none | in-phase (pull only while the bob moves toward her)
const RANDOM_WINDOWS = [[4.2, 4.7], [6.0, 6.5], [8.1, 8.6], [10.0, 10.5]];                      // evenly "random" — incommensurate with the period
const WRONG_WINDOWS = [[25.0, 25.9], [27.1, 28.0], [29.3, 30.2], [31.4, 32.3]];                 // narrative only: Pip tugs at the wrong moments (bob moving away → slack thread)
const IN_PHASE = [35.0, 49.0], DRILL_FROM = 53.0;  // from 53 s the Giant's drill vibrates the bench at the pendulum's own period
export const T_START = 0.0;
const tab = (() => { const dt = 1 / 240, N = 60 * 240 + 2, th = new Float64Array(N), om = new Float64Array(N), pull = new Float64Array(N);
  let x = 0.06, v = 0, hit = null; const xc = -Math.asin((BELL_X - 1.2 - BOB_R) / L);  // contact angle with the bell (θ<0 = toward +x)  // starts nearly at rest (finger flick left it with a small swing)
  const acc = (x, v, f, tt) => -(G / L) * Math.sin(x) - 2 * ZETA * W0 * v + f * (PULL / L) * Math.cos(x) + (tt >= DRILL_FROM ? 0.9 * Math.cos(W0 * tt) * Math.cos(x) / L * 4 : 0);
  for (let i = 0; i < N; i++) {
    const t = i * dt; th[i] = x; om[i] = v;
    const inWin = (w) => w.some(([a, b]) => t >= a && t < b);
    // thread is taut (and force acts) only while the bob moves toward Pip (v > 0); bad-timing windows pull while it moves away → slack → no force
    const want = hit === null && (inWin(RANDOM_WINDOWS) || (t >= IN_PHASE[0] && t < IN_PHASE[1] && Math.abs(x) < 0.95));
    const f = want && v > 0.0001 ? 1 : 0, bench = t >= DRILL_FROM ? 1 : 0;
    pull[i] = f;
    const k = (xx, vv) => [vv, acc(xx, vv, f, t)];
    const [a1, b1] = k(x, v), [a2, b2] = k(x + dt / 2 * a1, v + dt / 2 * b1), [a3, b3] = k(x + dt / 2 * a2, v + dt / 2 * b2), [a4, b4] = k(x + dt * a3, v + dt * b3);
    x += dt / 6 * (a1 + 2 * a2 + 2 * a3 + a4); v += dt / 6 * (b1 + 2 * b2 + 2 * b3 + b4);
    if (x <= xc) { x = xc; if (v < 0) { if (hit === null) hit = t; v = -0.3 * v; } }  // inelastic bump on the bell: it can never pass through it
  }
  return { dt, th, om, pull, hit };
})();
const at = (arr, t) => arr[Math.min(arr.length - 1, Math.max(0, Math.round(t / tab.dt)))];
export const theta = (t) => at(tab.th, t), omega = (t) => at(tab.om, t), pulling = (t) => at(tab.pull, t) > 0;
export const bobPos = (t) => { const a = theta(t); return { x: PIVOT.x - L * Math.sin(a), y: PIVOT.y - L * Math.cos(a) }; };  // θ>0 swings toward −x (Pip's side)
export const amplitudeIn = (t0, t1) => { let m = 0; for (let t = t0; t <= t1; t += 0.01) m = Math.max(m, Math.abs(theta(t))); return m; };
export const bellHitTime = () => tab.hit;
const slack = (t) => WRONG_WINDOWS.some(([a, b]) => t >= a && t < b);
export const pullPose = (t) => pulling(t) || slack(t);   // Pip's arms: also yanks at the wrong moments (thread slack)
