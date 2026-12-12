import test from 'node:test';
import assert from 'node:assert/strict';
import { pip, solids } from '../episodes/ep12-pip-draws-the-map/scene.js';
import { R_CUP, R_RING, NRING, NOOK, ringPos, LEGS, T_END, pipPath, SPEED, WAY, DOOR } from '../episodes/ep12-pip-draws-the-map/physics.js';
import { checkPip } from '../src/world/sim.js';
test('EP12: Pip never clips / teleports (Nook is a collider)', () => assert.deepEqual(checkPip(pip, solids, { t1: 60 }), []));
test('EP12: Pip walks at constant speed ≤ 6.01 u/s between rings and visits all ten rings in order', () => {
  for (let t = LEGS[0].arrive; t < T_END; t += 1 / 30) { const a = pipPath(t), b = pipPath(t + 1 / 30); const sp = Math.hypot(b.x - a.x, b.z - a.z) * 30; assert.ok(sp <= SPEED + 0.01, `speed ${sp}`); }
  for (let k = 0; k < NRING; k++) { const p = pipPath(LEGS[k].arrive + 0.1), r = ringPos(k); assert.ok(Math.hypot(p.x - r.x, p.z - r.z) < 0.01, `ring ${k}`); if (k) assert.ok(LEGS[k].arrive > LEGS[k - 1].arrive); }
});
test('EP12: the map is coherent — every ring lies inside the cup ring (EP01), neighbours overlap (R_RING·2 > spacing), the spiral winds inward to the Nook', () => {
  for (let k = 0; k < NRING; k++) { const r = ringPos(k); assert.ok(Math.hypot(r.x, r.z) + R_RING < R_CUP + 1e-9, `ring ${k} leaves the cup ring`); if (k) assert.ok(Math.hypot(r.x, r.z) < Math.hypot(ringPos(k - 1).x, ringPos(k - 1).z)); }
  for (let k = 1; k < NRING; k++) { const a = ringPos(k - 1), b = ringPos(k); assert.ok(Math.hypot(a.x - b.x, a.z - b.z) < 2 * R_RING, `rings ${k - 1},${k} do not overlap`); }
});
test('EP12: the walked path never enters the Nook footprint (1 u margin) and ends at its door', () => {
  for (let t = LEGS[0].arrive; t <= T_END; t += 1 / 60) { const p = pipPath(t); assert.ok(!(Math.abs(p.x) < NOOK.hx + 1 && Math.abs(p.z) < NOOK.hz + 1), `inside Nook margin at ${t.toFixed(2)}`); }
  const e = pipPath(T_END); assert.ok(Math.hypot(e.x - DOOR.x, e.z - DOOR.z) < 1e-9);
});
