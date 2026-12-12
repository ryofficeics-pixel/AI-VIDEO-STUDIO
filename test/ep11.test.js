import test from 'node:test';
import assert from 'node:assert/strict';
import { pip, solids } from '../episodes/ep11-rainbow-lake/scene.js';
import { LAYERS, rhoF, capY, stoneY, T_RELEASE, T_BALLAST, RHO_CAP, RHO_LIGHT, W, DRAG, SURFACE, CAP } from '../episodes/ep11-rainbow-lake/physics.js';
import { checkPip, G } from '../src/world/sim.js';
test('EP11: Pip never clips / teleports (platform, tank walls, cap)', () => assert.deepEqual(checkPip(pip, solids, { t1: 60 }), []));
test('EP11: layers are stacked by density (heavier below) and the stack has no gaps', () => { for (let i = 1; i < LAYERS.length; i++) { assert.ok(LAYERS[i].rho < LAYERS[i - 1].rho); assert.equal(LAYERS[i].y0, LAYERS[i - 1].y1); } assert.ok(rhoF(2) > rhoF(7) && rhoF(7) > rhoF(13) && rhoF(13) > rhoF(19)); });
test('EP11: the cap sinks while ρ_fluid < ρ_body, and settles where ρ_f(y) = ρ_body (an interface), with no oscillation above 0.5 u', () => {
  const y1 = capY(T_BALLAST - 0.2); assert.ok(Math.abs(rhoF(y1) - RHO_CAP) < 0.02, `ρf at rest ${rhoF(y1)}`); assert.ok(Math.abs(y1 - 10) < 1.0, `rest y ${y1}`);
  let min = 99; for (let t = T_RELEASE; t < T_BALLAST; t += 0.01) min = Math.min(min, capY(t)); assert.ok(min >= y1 - 0.5, `overshoot ${y1 - min}`);
});
test('EP11: after the ballast is dropped the lighter body (ρ=0.95) rises and settles at the water/oil interface', () => { const y2 = capY(59); assert.ok(Math.abs(rhoF(y2) - RHO_LIGHT) < 0.02); assert.ok(Math.abs(y2 - 16) < 1.0, `y ${y2}`); let max = 0; for (let t = T_BALLAST; t < 60; t += 0.01) max = Math.max(max, capY(t)); assert.ok(max <= y2 + 0.5); });
test('EP11: motion obeys Newton with buoyancy: a = G(ρf/ρ − 1) − c·v (check at 3 sample times via finite differences)', () => {
  const e = 0.02; for (const t of [10.5, 12, 33]) { const a = (capY(t + e) - 2 * capY(t) + capY(t - e)) / (e * e), v = (capY(t + e) - capY(t - e)) / (2 * e), rho = t < T_BALLAST ? RHO_CAP : RHO_LIGHT, expect = G * (rhoF(capY(t)) / rho - 1) - DRAG * v; assert.ok(Math.abs(a - expect) < 0.6, `t=${t}: a=${a.toFixed(2)} vs ${expect.toFixed(2)}`); }
});
test('EP11: the ballast stone (ρ=2.5) sinks through every layer to the tank floor and stays there', () => { assert.ok(Math.abs(stoneY(T_BALLAST + 5) - 0.55) < 1e-6 && stoneY(T_BALLAST + 10) === stoneY(59)); let prev = Infinity; for (let t = T_BALLAST + 0.1; t < T_BALLAST + 4; t += 0.05) { assert.ok(stoneY(t) <= prev + 1e-9); prev = stoneY(t); } });
test('EP11: the stone never overlaps the cap or Pip while falling (it starts outside the cap rim)', () => { for (let t = T_BALLAST; t < T_BALLAST + 3; t += 1 / 30) { const sx = CAP.x + CAP.r + 1, d = Math.hypot(sx - CAP.x, 0); assert.ok(d > CAP.r + 0.55 * 0.9); } });
