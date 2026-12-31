import { test } from 'node:test';
import assert from 'node:assert/strict';
import { BAGS, FRAME, pose, bounds } from '../demos/evidence-noir/scenes/motion.js';

const times = Array.from({ length: 301 }, (_, i) => i / 30);
const { receipt, watch } = BAGS;

test('bags never intersect', () => {
  for (const t of times) assert.ok(bounds(receipt, t).b < bounds(watch, t).t, `t=${t}`);
});
test('resting bags are fully in frame, below the text band', () => {
  for (const b of [receipt, watch]) { const r = bounds(b, 10); assert.ok(r.l >= 0 && r.r <= FRAME.w && r.b <= FRAME.h && r.t > 400); }
});
test('bags start off screen', () => {
  for (const b of [receipt, watch]) { const r = bounds(b, 0); assert.ok(r.r < 0 || r.l > FRAME.w); }
});
test('friction slide: constant deceleration, ends at rest', () => {
  for (const b of [receipt, watch]) {
    const d = 0.1, x = (i) => pose(b, b.at + i * d).dx;
    const acc = [1, 2, 3, 4, 5, 6, 7, 8, 9].map((i) => x(i + 1) - 2 * x(i) + x(i - 1));
    for (const a of acc) assert.ok(Math.abs(a - acc[0]) < 1e-6);
    assert.equal(Math.abs(pose(b, b.at + b.dur + 1).dx), 0);
  }
});
