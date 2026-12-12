import test from 'node:test';
import assert from 'node:assert/strict';
import { pip, solids } from '../episodes/ep09-crack-cradle/scene.js';
import { N, L, R, theta, events, X, Y, REL, MASS, DT, GAMMA } from '../episodes/ep09-crack-cradle/physics.js';
import { checkPip, G } from '../src/world/sim.js';
test('EP09: Pip never clips / teleports (balls, posts, beam are colliders)', () => assert.deepEqual(checkPip(pip, solids, { t1: 60 }), []));
test('EP09: momentum is conserved at every impact and energy never increases', () => {
  const ev = events(); assert.ok(ev.length > 50); for (const e of ev) { assert.ok(Math.abs(e.after[0] - e.before[0]) < 1e-6, `momentum ${e.t}`); assert.ok(e.after[1] <= e.before[1] + 1e-9, `energy ${e.t}`); }
});
test('EP09: the balls never overlap each other (≤ 1 mm-scale penetration) and never pass through one another', () => {
  for (let t = 0; t < 60; t += 1 / 120) for (let i = 0; i < N - 1; i++) { const xi = X(i, theta(i, t)), xj = X(i + 1, theta(i + 1, t)); assert.ok(xj - xi >= 2 * R - 0.06, `balls ${i},${i + 1} overlap ${(2 * R - (xj - xi)).toFixed(3)} at ${t.toFixed(2)}`); }
});
test('EP09: cradle effect — k balls released from one end send ≈ k balls out of the other end (momentum + energy)', () => {
  for (const r of REL) { let best = 0; for (let t = r.t; t < r.t + 2.2; t += 0.01) { const out = Array.from({ length: r.k }, (_, j) => Math.abs(theta(N - 1 - j, t))); best = Math.max(best, Math.min(...out)); } assert.ok(best > 0.7 * r.th0, `release k=${r.k}: far balls reach only ${best.toFixed(2)} vs ${r.th0}`); }
});
test('EP09: mechanical energy never exceeds the energy put in by Pip (no free energy) between releases', () => {
  const E = (t) => { let e = 0; for (let i = 0; i < N; i++) { const a = theta(i, t - 1e-3), b = theta(i, t + 1e-3), v = (L * (b - a)) / 2e-3; e += MASS[i] * (0.5 * v * v + G * L * (1 - Math.cos(theta(i, t)))); } return e; };
  for (const [i, r] of REL.entries()) { const E0 = E(Math.max(0.01, r.t - 2.05)) + r.k * G * L * (1 - Math.cos(r.th0)); const tEnd = i + 1 < REL.length ? REL[i + 1].t - 2.1 : 60; for (let t = r.t + 0.05; t < tEnd; t += 0.05) assert.ok(E(t) <= E0 * 1.08 + 1.0, `energy ${E(t).toFixed(1)} > ${E0.toFixed(1)} at ${t.toFixed(2)}`); }
});
test('EP09: held balls move only when Pip holds the thread (no motion of the pack at rest)', () => { for (let t = 16; t < 17; t += 0.1) assert.ok(Math.abs(theta(0, t)) < 0.5); });
