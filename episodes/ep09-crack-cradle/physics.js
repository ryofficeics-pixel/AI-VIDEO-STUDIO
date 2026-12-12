// EP09 (pure): Newton's cradle. N pendulum balls (string length L, radius R, mass m_i) hang touching. Each ball: θ'' = −(G/L) sin θ − γ θ' (air drag γ).
// Collisions are 1-D along x between neighbours with restitution E (steel ≈ 0.96): momentum Σ m v is conserved at each impact, kinetic energy never increases.
// Pip pulls the first k balls aside to −θ0 with a thread and lets go at T_REL; the same number leave at the far end (momentum + energy).
import { G } from '../../src/world/sim.js';
export const N = 5, L = 8, R = 1, GAP = 0.02, GAMMA = 0.06, E = 0.96, PIVOT_Y = 11, DT = 1 / 480, T_END = 60;
export const MASS = [1, 1, 1, 1, 1];
export const REL = [{ t: 1.2, k: 2, th0: 0.5 }, { t: 26, k: 3, th0: 0.45 }, { t: 42, k: 1, th0: 0.55 }];          // release events (first k balls from the left)
export const rest = (i) => (i - (N - 1) / 2) * (2 * R + GAP);
export const X = (i, th) => rest(i) + L * Math.sin(th);
export const Y = (th) => PIVOT_Y - L * Math.cos(th);
let SIM = null;
function run() {
  const steps = Math.round(T_END / DT) + 1, th = new Float64Array(N), w = new Float64Array(N); const out = new Float32Array(steps * N); const events = [];
  let held = null, ei = 0, hold = new Array(N).fill(false); const wn = (G / L);
  for (let s = 0; s < steps; s++) {
    const t = s * DT;
    if (ei < REL.length && t >= REL[ei].t - 2 && !held) { held = { k: REL[ei].k, th0: REL[ei].th0, t0: REL[ei].t - 2, from: Array.from(th) }; }
    if (held) { const u = held.t0 < 0 ? 1 : Math.min(1, Math.max(0, (t - held.t0) / 1.8)), e = u * u * (3 - 2 * u); for (let i = 0; i < held.k; i++) { th[i] = held.from[i] * (1 - e) - held.th0 * e; w[i] = 0; } if (t >= REL[ei].t) { held = null; ei++; } }
    for (let i = 0; i < N; i++) out[s * N + i] = th[i];
    // integrate free balls (semi-implicit); held balls are carried by the thread
    for (let i = 0; i < N; i++) { if (held && i < held.k) continue; w[i] += (-wn * Math.sin(th[i]) - GAMMA * w[i]) * DT; th[i] += w[i] * DT; }
    // collisions: iterate pairs until no approaching contact
    for (let it = 0; it < 20; it++) { let any = false; for (let i = 0; i < N - 1; i++) { if (held && i + 1 < held.k) continue; const xi = X(i, th[i]), xj = X(i + 1, th[i + 1]); const va = L * Math.cos(th[i]) * w[i], vb = L * Math.cos(th[i + 1]) * w[i + 1];
      if (xi + R >= xj - R - 1e-9 && va > vb) { const m1 = MASS[i], m2 = MASS[i + 1], ua = ((m1 - E * m2) * va + (1 + E) * m2 * vb) / (m1 + m2), ub = ((m2 - E * m1) * vb + (1 + E) * m1 * va) / (m1 + m2); w[i] = ua / (L * Math.cos(th[i])); w[i + 1] = ub / (L * Math.cos(th[i + 1])); events.push({ t, i, before: [m1 * va + m2 * vb, 0.5 * m1 * va * va + 0.5 * m2 * vb * vb], after: [m1 * ua + m2 * ub, 0.5 * m1 * ua * ua + 0.5 * m2 * ub * ub] }); any = true; } } if (!any) break; }
  }
  SIM = { out, events, steps };
}
export const theta = (i, t) => { if (!SIM) run(); const f = Math.min(SIM.steps - 2, Math.max(0, t / DT)), s = Math.floor(f), u = f - s; return SIM.out[s * N + i] * (1 - u) + SIM.out[(s + 1) * N + i] * u; };
export const events = () => { if (!SIM) run(); return SIM.events; };
export const heldUntil = (t) => REL.find((r) => t < r.t && t >= r.t - 2);
