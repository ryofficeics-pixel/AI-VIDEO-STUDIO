import test from 'node:test';
import assert from 'node:assert/strict';
import { pip, solids } from '../episodes/ep05-drop-of-daylight/scene.js';
import { DROPS, dropY, FALL_T, landT, LID_Y, PIPE_Y, focal, spotRadius, R_OF, LID_BOTTOM } from '../episodes/ep05-drop-of-daylight/physics.js';
import { checkPip, G } from '../src/world/sim.js';
test('EP05: Pip never clips / teleports', () => assert.deepEqual(checkPip(pip, solids, { t1: 60 }), []));
test('EP05: drops fall with accel −G and land exactly on the lid', () => {
  const h = PIPE_Y - 0.9 - LID_Y; assert.ok(Math.abs(0.5 * G * FALL_T * FALL_T - h) < 1e-9);
  for (let i = 0; i < DROPS.length; i++) { const dt = 0.02, a = dropY(i, DROPS[i] + 0.3), b = dropY(i, DROPS[i] + 0.3 + dt), c = dropY(i, DROPS[i] + 0.3 + 2 * dt); assert.ok(Math.abs((c - 2 * b + a) / dt ** 2 + G) < 1e-6); assert.ok(dropY(i, landT(i) - 1e-6) >= LID_Y - 1e-3); assert.equal(dropY(i, landT(i) + 0.01), null); }
});
test('EP05: lens law — focus reaches the floor exactly at the last drop, never before (R/(n−1))', () => {
  for (let n = 1; n < 5; n++) assert.ok(focal(n) > LID_BOTTOM, `n=${n} f=${focal(n)}`);
  assert.ok(Math.abs(focal(5) - LID_BOTTOM) < 0.06, `f5=${focal(5)}`);
  const r = [1, 2, 3, 4, 5].map((n) => spotRadius(n)); for (let i = 1; i < r.length; i++) assert.ok(r[i] <= r[i - 1] + 1e-9, 'spot shrinks as lens strengthens');
});
test('EP05: no drop passes through Pip (no drop collider overlaps her while falling)', () => {
  for (let t = 0; t <= 60; t += 1 / 30) { const p = pip(t); for (let i = 0; i < DROPS.length; i++) { const y = dropY(i, t); if (y == null) continue; assert.ok(Math.hypot(p.x - (-6.5), p.z - 3) > 1.35 || y > p.y + 1.8 || y + 0.7 < p.y, `drop ${i} hits Pip at ${t.toFixed(2)}`); } }
});
import { LENS_R } from '../episodes/ep05-drop-of-daylight/physics.js';
import { LIDX } from '../episodes/ep05-drop-of-daylight/scene.js';
test('EP05: Pip never intersects the lens dome (on the lid)', () => { for (let t = 0; t <= 60; t += 1 / 30) { const p = pip(t); if (p.y > 3.9 && p.y < 6) assert.ok(Math.hypot(p.x - LIDX, p.z - 3) > LENS_R + 0.9, `Pip in lens at ${t.toFixed(2)}`); } });
