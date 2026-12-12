import test from 'node:test';
import assert from 'node:assert/strict';
import { pip, solids } from '../episodes/ep06-hollow-vs-solid/scene.js';
import { ROLLS, roll, acc, TH, TOP, BOT, SLOPE_L, slopeY, WALL_X, finishTime, chock, CHOCK_R, slideEnd, D } from '../episodes/ep06-hollow-vs-solid/physics.js';
import { checkPip, G } from '../src/world/sim.js';
test('EP06: Pip never clips / teleports', () => assert.deepEqual(checkPip(pip, solids, { t1: 60 }), []));
test('EP06: rolls stay tangent to the incline (distance from centre to surface = r) and on the floor after it', () => {
  for (let i = 0; i < ROLLS.length; i++) for (let t = 0; t <= 60; t += 1 / 30) { const q = roll(i, t), R = ROLLS[i]; if (q.onSlope) { const dist = (q.x - TOP.x) * Math.sin(TH) + (q.y - TOP.y) * Math.cos(TH); assert.ok(Math.abs(dist - R.r) < 1e-6, `roll ${i} off slope at ${t}: ${dist}`); } else assert.ok(Math.abs(q.y - R.r) < 1e-9); }
});
test('EP06: energy law at the bottom: ½mv²(1+k) = mGΔh, and rolling without slipping ω·r = v', () => {
  for (let i = 0; i < ROLLS.length; i++) { const R = ROLLS[i], { v } = slideEnd(i), h = TOP.y - BOT.y; assert.ok(Math.abs(0.5 * v * v * (1 + R.k) - G * h) < 1e-6, `roll ${i}`); }
  for (let i = 0; i < ROLLS.length; i++) for (let t = ROLLS[i].t0 + 0.2; t < ROLLS[i].t0 + 3; t += 0.25) { const R = ROLLS[i], a = roll(i, t), b = roll(i, t + 1e-4), ds = Math.hypot(b.x - a.x, b.y - a.y) / 1e-4; assert.ok(Math.abs(ds - a.v) < 0.02 * a.v + 0.01, `speed mismatch ${i}`); assert.ok(Math.abs((b.spin - a.spin) / 1e-4 * R.r - a.v) < 0.02 * a.v + 0.01); }
});
test('EP06: the solid always beats the hollow of the same race; size does not decide', () => { assert.ok(finishTime(0) < finishTime(1)); assert.ok(finishTime(2) < finishTime(3)); assert.ok(finishTime(1) - finishTime(0) > 0.4); assert.ok(finishTime(3) - finishTime(2) > 0.4); });
test('EP06: rolls decelerate with finite friction (≤ D) and stop before the wall; no roll overlaps another', () => {
  for (let i = 0; i < ROLLS.length; i++) { for (let t = 0; t < 60; t += 1 / 30) { const q = roll(i, t), q2 = roll(i, t + 1 / 30); assert.ok(q.x + ROLLS[i].r < WALL_X - 0.5, `roll ${i} at wall`); assert.ok(Math.abs(q2.v - q.v) / (1 / 30) <= Math.max(D, acc(ROLLS[i].k)) + 1e-6, `decel too hard roll ${i} ${t}`); } }
  for (let t = 0; t < 60; t += 1 / 30) for (let i = 0; i < 4; i++) for (let j = i + 1; j < 4; j++) { const a = roll(i, t), b = roll(j, t); assert.ok(Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z) >= ROLLS[i].r + ROLLS[j].r - 1e-6 || Math.abs(a.z - b.z) > ROLLS[i].r + ROLLS[j].r - 0.01, `roll ${i} overlaps ${j} at ${t}`); }
});
test('EP06: chocks touch their roll exactly (rest equilibrium) and lie on the slope', () => {
  for (let i = 0; i < ROLLS.length; i++) { const R = ROLLS[i], q = roll(i, 0), c = chock(i); assert.ok(Math.abs(Math.hypot(q.x - c.x, q.y - c.y) - (R.r + CHOCK_R)) < 1e-6); const dist = (c.x - TOP.x) * Math.sin(TH) + (c.y - TOP.y) * Math.cos(TH); assert.ok(Math.abs(dist - CHOCK_R) < 1e-6, `chock ${i} not on slope: ${dist}`); assert.ok(c.x > q.x, 'chock downhill of roll'); }
});
