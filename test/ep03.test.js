import test from 'node:test';
import assert from 'node:assert/strict';
import { pip, solids } from '../episodes/ep03-bell-too-far/scene.js';
import { W0, PERIOD, amplitudeIn, bobPos, bellHitTime, theta, omega, L, BELL_X, BOB_R } from '../episodes/ep03-bell-too-far/physics.js';
import { checkPip, G } from '../src/world/sim.js';
test('EP03: Pip never clips / teleports / breaks gravity (bob, bell, column, beam are colliders)', () => assert.deepEqual(checkPip(pip, solids, { t1: 60 }), []));
test('EP03: natural period = 2π√(L/g)', () => assert.ok(Math.abs(PERIOD - 2 * Math.PI * Math.sqrt(L / G)) < 1e-9));
test('EP03: resonance — in-phase pulling builds far more amplitude than random pulling', () => assert.ok(amplitudeIn(40, 48) > 3 * amplitudeIn(3, 12)));
test('EP03: bob stays on a circle of radius L, never passes through the bell, rings it once pulled in phase', () => {
  for (let t = 0; t <= 60; t += 1 / 30) { const b = bobPos(t); assert.ok(Math.abs(Math.hypot(b.x, 10 - b.y) - L) < 1e-9); assert.ok(b.x <= BELL_X - 1.2 - BOB_R + 1e-6, `bob passes bell at ${t}`); }
  const h = bellHitTime(); assert.ok(h > 44 && h < 50, `hit at ${h}`);
});
test('EP03: energy never created from nothing before the first pull (pendulum free decay)', () => { const e = (t) => 0.5 * omega(t) ** 2 + (G / L) * (1 - Math.cos(theta(t))); assert.ok(e(2.5) <= e(0.3) + 1e-3); });
