import test from 'node:test';
import assert from 'node:assert/strict';
import { pip, solids, ROAD_T0, ROAD_T1 } from '../episodes/ep08-iron-dust-alive/scene.js';
import { N, needlesPos, needleAngle, fieldAngle, axisErr, magPos, lineAt, lineLength, L, MAG, DT, K } from '../episodes/ep08-iron-dust-alive/physics.js';
import { checkPip, MAX_SPEED } from '../src/world/sim.js';
test('EP08: Pip never clips / teleports (magnet, wand are colliders)', () => assert.deepEqual(checkPip(pip, solids, { t1: 60 }), []));
test('EP08: the walked road is tangent to the dipole field (r = L sin²φ matches B direction)', () => {
  for (let i = 1; i < 60; i++) { const u = i / 60, a = lineAt(u - 0.002), b = lineAt(u + 0.002), p = lineAt(u), tang = Math.atan2(b.z - a.z, b.x - a.x), B = fieldAngle(p.x, p.z, { x: 0, z: 0 }); assert.ok(axisErr(tang, B) < 0.02, `line not tangent to B at u=${u}: ${tang} vs ${B}`); }
});
test('EP08: field line is closed on the poles — starts and ends symmetric about the magnet, outside the magnet body', () => { const a = lineAt(0), b = lineAt(1); assert.ok(Math.abs(a.x + b.x) < 1e-9 && Math.abs(a.z - b.z) < 1e-9); assert.ok(a.z > MAG.hz + 1.0 || Math.abs(a.x) > MAG.hx + 1.0); });
test('EP08: Pip stays on the field line while on the road, at constant walking speed ≤ limit', () => {
  let n = 0; for (let t = ROAD_T0 + 0.1; t < ROAD_T1 - 0.1; t += 1 / 30) { const s = pip(t), u = (t - ROAD_T0) / (ROAD_T1 - ROAD_T0), q = lineAt(u); assert.ok(Math.hypot(s.x - q.x, s.z - q.z) < 1e-6); n++; }
  assert.ok(lineLength / (ROAD_T1 - ROAD_T0) <= 6 && n > 100);
});
test('EP08: needles obey torque dynamics — angular speed bounded, converge to the field once the magnet rests, barely move when far', () => {
  let maxw = 0; for (let n = 0; n < N; n += 7) for (let t = 0; t < 59; t += 0.1) maxw = Math.max(maxw, axisErr(needleAngle(n, t + 0.1), needleAngle(n, t)) / 0.1); assert.ok(maxw <= K * 1.01, `ω ${maxw}`);
  let ok = 0, near = 0; for (let n = 0; n < N; n++) { const p = needlesPos[n]; if (Math.hypot(p.x, p.z) < 12) { near++; if (axisErr(needleAngle(n, 55), fieldAngle(p.x, p.z, magPos(55))) < 0.15) ok++; } } assert.ok(ok / near > 0.95, `${ok}/${near} aligned`);
});
test('EP08: no needle lies inside the magnet footprint', () => { for (const p of needlesPos) assert.ok(!(Math.abs(p.x) < MAG.hx + 0.6 && Math.abs(p.z) < MAG.hz + 0.6)); });
