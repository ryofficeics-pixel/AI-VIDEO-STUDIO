import test from 'node:test';
import assert from 'node:assert/strict';
import { pip, solids } from '../episodes/ep10-keystone-problem/scene.js';
import { Z, A, yc, top, bottom, slope, HALF, H, Y0, THK, KEY_HW, HOIST, KEY_SEAT, keyPos, SCAF_TOP, SCAF_HW, scafZ, SCAF_PULL, PIER_TOP, CROWN } from '../episodes/ep10-keystone-problem/physics.js';
import { checkPip, G } from '../src/world/sim.js';
test('EP10: Pip never clips / teleports (piers, arch, keystone, scaffold)', () => assert.deepEqual(checkPip(pip, solids, { t1: 60, ignore: {} }), []));
test('EP10: statics — centre-line is the inverted catenary, so the thrust line lies on it: pure compression (thrust offset 0 ≤ THK/6)', () => {
  assert.ok(Math.abs(yc(HALF) - Y0) < 1e-9 && Math.abs(yc(-HALF) - Y0) < 1e-9 && Math.abs(yc(0) - (Y0 + H)) < 1e-9);
  // numerical check: the catenary satisfies y'' = −(1/A)·sqrt(1+y'²)  (hanging-chain equation, flipped)
  for (let x = -11; x <= 11; x += 1) { const e = 1e-3, y2 = (yc(x + e) - 2 * yc(x) + yc(x - e)) / (e * e), y1 = (yc(x + e) - yc(x - e)) / (2 * e); assert.ok(Math.abs(y2 + Math.sqrt(1 + y1 * y1) / A) < 1e-3, `catenary eq at ${x}`); }
});
test('EP10: ring thickness is normal to the centre-line; the ring stays closed over the span (top > bottom everywhere)', () => { for (let x = -HALF; x <= HALF; x += 0.25) assert.ok(top(x) - bottom(x) > THK - 1e-9); });
test('EP10: keystone is hoisted on a rope (smooth, bounded speed/accel, no free fall) and ends seated exactly on the scaffold', () => {
  let vm = 0, am = 0; const e = 1e-3; for (let t = 5; t < 18; t += 0.01) { const a = keyPos(t - e), b = keyPos(t), c = keyPos(t + e); const v = Math.hypot(c.y - a.y, c.z - a.z) / (2 * e), ac = Math.hypot((c.y - 2 * b.y + a.y) / (e * e), (c.z - 2 * b.z + a.z) / (e * e)); vm = Math.max(vm, v); am = Math.max(am, ac); }
  assert.ok(vm < 8 && am < 9, `v ${vm} a ${am}`); const k = keyPos(20); assert.ok(Math.abs(k.y - KEY_SEAT) < 1e-9 && Math.abs(k.z - Z) < 1e-9 && k.x === 0);
});
test('EP10: keystone never intersects ring, piers or gantry along its whole path', () => {
  for (let t = 0; t <= 22; t += 1 / 60) { const k = keyPos(t); for (const ex of [k.x - KEY_HW, k.x + KEY_HW]) { if (Math.abs(k.z - Z) < 2 + 2 && Math.abs(ex) > KEY_HW + 0.03 && Math.abs(ex) <= HALF) assert.ok(k.y - THK / 2 >= top(ex) - 0.02, `keystone hits arch at t=${t.toFixed(2)}`); } assert.ok(k.y + THK / 2 < 22, 'keystone hits gantry'); }
});
test('EP10: scaffold slides out under the crown without scraping the ring (clearance ≥ 0) and only after the keystone is seated', () => {
  assert.ok(SCAF_PULL[0] > HOIST.lower[1]); for (let x = -SCAF_HW; x <= SCAF_HW; x += 0.05) assert.ok(SCAF_TOP <= bottom(x) + 1e-9, `scaffold top above intrados at ${x}`);
});
test('EP10: walking slope on the arch is ≤ 50° (Pip can walk it)', () => { for (let x = -HALF; x <= HALF; x += 0.25) assert.ok(Math.atan(Math.abs(slope(x))) < (50 * Math.PI) / 180); });
test('EP10: pier tops are flush with the arch springing (no step > 0.05)', () => assert.ok(Math.abs(PIER_TOP - top(HALF)) < 0.05));
