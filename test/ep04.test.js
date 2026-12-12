import test from 'node:test';
import assert from 'node:assert/strict';
import { pip, solids, walls } from '../episodes/ep04-static-stampede/scene.js';
import { N, BR, SEP, PEN, hops, bunnyPos, HOP_T } from '../episodes/ep04-static-stampede/physics.js';
import { checkPip, G } from '../src/world/sim.js';
test('EP04: Pip never clips / teleports (walls, roof, bunnies are colliders)', () => assert.deepEqual(checkPip(pip, solids, { t1: 60 }), []));
test('EP04: bunnies never overlap each other', () => { for (let t = 0; t <= 60; t += 1 / 30) for (let i = 0; i < N; i++) for (let j = i + 1; j < N; j++) { const a = bunnyPos(i, t), b = bunnyPos(j, t); assert.ok(Math.hypot(a.x - b.x, a.z - b.z) >= 2 * BR * 0.95 - 1e-6, `bunnies ${i},${j} overlap at ${t.toFixed(2)}`); } });
test('EP04: bunnies never enter walls or roof volume', () => {
  for (let t = 0; t <= 60; t += 1 / 30) for (let i = 0; i < N; i++) { const b = bunnyPos(i, t); for (const w of walls) { if (w.id === 'roof') { if (b.y + 2 * BR > w.y0 && Math.abs(b.x - w.x) < w.hx && Math.abs(b.z - w.z) < w.hz) assert.fail(`bunny ${i} hits roof ${t}`); continue; }
    if (Math.abs(b.x - w.x) < w.hx + BR * 0.9 && Math.abs(b.z - w.z) < w.hz + BR * 0.9) assert.fail(`bunny ${i} inside ${w.id} at ${t.toFixed(2)}`); } }
});
test('EP04: every hop is ballistic (apex = G·T²/8) and speed-bounded', () => { for (const h of hops) for (const x of h.list) { assert.ok(Math.hypot(x.to.x - x.from.x, x.to.z - x.from.z) / HOP_T < 15); } let mx = 0; for (let t = 0; t < 60; t += 1 / 60) for (let i = 0; i < N; i++) mx = Math.max(mx, bunnyPos(i, t).y); assert.ok(Math.abs(mx - G * HOP_T * HOP_T / 8) < 0.05, `apex ${mx}`); });
test('EP04: the whole herd ends inside the pen', () => { for (let i = 0; i < N; i++) { const b = bunnyPos(i, 40); assert.ok(b.x > PEN.x0 + BR && b.x < PEN.x1 - BR && b.z > PEN.z0 + BR && b.z < PEN.z1 - BR, `bunny ${i} outside pen at (${b.x.toFixed(1)},${b.z.toFixed(1)})`); } });
test('EP04: no pull without charge — bunnies stay put before the rub', () => { for (let i = 0; i < N; i++) assert.ok(hops[i].list.every((h) => h.t0 >= 0.4)); });
