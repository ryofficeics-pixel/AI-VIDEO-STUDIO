import test from 'node:test';
import assert from 'node:assert/strict';
import { retime } from '../src/story/retime.js';
test('retime shifts overlapping lines minimally and never earlier', () => {
  const s = { duration: 60, lines: [{ id: 'a', t: 1 }, { id: 'b', t: 2 }, { id: 'c', t: 20 }] }; const r = retime(s, { a: { duration: 3 }, b: { duration: 1 }, c: { duration: 1 } }, { maxShift: 3 });
  assert.deepEqual(s.lines.map((l) => l.t), [1, 4.2, 20]); assert.equal(r.problems.length, 0);
});
test('retime reports shifts beyond maxShift', () => { const s = { duration: 60, lines: [{ id: 'a', t: 0 }, { id: 'b', t: 1 }] }; assert.ok(retime(s, { a: { duration: 6 }, b: { duration: 1 } }).problems.length > 0); });
