import test from 'node:test';
import assert from 'node:assert/strict';
import { pip, solids } from '../episodes/ep02-coin-refused-to-fall/scene.js';
import { R, TH, tilt, centerY, precRate, topplePhi, toppleDone, T_FALL, T_TREMOR } from '../episodes/ep02-coin-refused-to-fall/physics.js';
import { checkPip, G } from '../src/world/sim.js';
test('EP02: Pip never clips, teleports or breaks gravity', () => { const v = checkPip(pip, solids, { t1: 60 }); assert.deepEqual(v, []); });
test('EP02: coins always touch the floor — never sink, never float (rim contact)', () => {
  for (let t = 0; t <= T_FALL; t += 1 / 30) { const ph = tilt(t), lowest = centerY(ph) - R * Math.sin(ph) - (TH / 2) * Math.cos(ph); assert.ok(Math.abs(lowest) < 1e-6, `coin A at ${t}s lowest=${lowest}`); }
  for (let t = 0; t <= 60; t += 1 / 30) { const ph = topplePhi(t), lowest = centerY(ph) - R * Math.sin(ph) - (TH / 2) * Math.cos(ph); assert.ok(Math.abs(lowest) < 1e-6, `coin B at ${t}s`); }
});
test('EP02: Euler-disc behaviour — tilt only increases, precession speeds up toward the fall', () => {
  let prev = Math.PI; for (let t = 0; t < T_FALL; t += 0.1) { const ph = tilt(t); assert.ok(ph <= prev + 1e-9); prev = ph; }
  assert.ok(precRate(46) > 1.5 * precRate(1));
});
test('EP02: still coin topples in physically plausible time (free toppling of a disc, ~0.4–1.2 s) only after the tremor', () => {
  assert.equal(topplePhi(T_TREMOR - 0.01) > 1.5, true); const dur = toppleDone() - T_TREMOR; assert.ok(dur > 0.4 && dur < 1.2, `topple ${dur}s`);
});
