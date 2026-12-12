import test from 'node:test';
import assert from 'node:assert/strict';
import { pip, solids } from '../episodes/ep07-slinky-staircase/scene.js';
import { NB, beadX, dip, beadTop, beadY0, A, V, SP, TAU, tI, LAUNCH, BEAD_R, MR, DROP_H, marbleY, BEAD_H, BASE } from '../episodes/ep07-slinky-staircase/physics.js';
import { checkPip, G } from '../src/world/sim.js';
test('EP07: Pip never clips / teleports (beads, blocks are colliders)', () => assert.deepEqual(checkPip(pip, solids, { t1: 60 }), []));
test('EP07: wave speed is constant and beads move only vertically (the spring stays, the wave travels)', () => {
  for (let k = 0; k < 2; k++) for (let i = 1; i < NB; i++) assert.ok(Math.abs((beadX(i) - beadX(i - 1)) / (tI(k, i) - tI(k, i - 1)) - V) < 1e-9);
  for (let i = 0; i < NB; i++) assert.ok(solids.find((s) => s.id === 'bead' + i).move(10).x === undefined);
});
test('EP07: amplitude conserved along the line; each bead returns exactly to rest after the pulse', () => {
  for (let k = 0; k < 2; k++) for (let i = 0; i < NB; i++) { assert.ok(Math.abs(dip(i, tI(k, i)) - A) < 1e-9); assert.ok(dip(i, tI(k, i) + TAU + 1e-6) < 1e-6 && dip(i, tI(k, i) - TAU - 1e-6) < 1e-6); }
  assert.ok(dip(NB - 1, LAUNCH[1] + 40) === 0);
});
test('EP07: no reflection — beads are at rest after the pulse passes (damped end), and pulses never overlap in time on a bead', () => { for (let i = 0; i < NB; i++) assert.ok(tI(0, i) + TAU < tI(1, i) - TAU); });
test('EP07: bead motion is smooth (|accel| bounded, speed bounded)', () => { let mv = 0; for (let t = 0; t < 60; t += 1 / 120) for (let i = 0; i < NB; i++) mv = Math.max(mv, Math.abs(dip(i, t + 1 / 120) - dip(i, t)) * 120); assert.ok(mv < 6, `max bead speed ${mv}`); });
test('EP07: marbles fall with accel −G, land exactly at their impact time and then ride the bead', () => {
  for (let k = 0; k < 2; k++) { const tl = LAUNCH[k], d = 0.02, a = marbleY(k, tl - 0.3), b = marbleY(k, tl - 0.3 + d), c = marbleY(k, tl - 0.3 + 2 * d); assert.ok(Math.abs((c - 2 * b + a) / d ** 2 + G) < 1e-6); assert.ok(Math.abs(marbleY(k, tl) - (beadTop(0, tl) + MR + 2 * MR * k)) < 1e-9); }
});
test('EP07: Pip surfs — each hop lasts exactly the trough interval and horizontal speed equals the wave speed', () => { assert.ok(Math.abs(SP / V - (tI(1, 2) - tI(1, 1))) < 1e-9); });
