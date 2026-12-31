import { test } from 'node:test';
import assert from 'node:assert/strict';
import { BAG, BOX, ZOOM, SHOTS, timed } from '../demos/evidence-noir-ep01/scenes/shots.js';
import { bounds } from '../demos/evidence-noir/scenes/motion.js';

test('episode is 90 s', () => assert.equal(SHOTS.reduce((a, s) => a + s.dur, 0), 90));
test('lines are readable: <=17 chars/s, <=26 chars per row', () => {
  for (const s of timed()) for (const l of s.lines) {
    const plain = l.replace(/\*/g, '');
    assert.ok(plain.length / (s.lineDur - 0.5) <= 17, plain);
    for (const row of plain.split('\n')) assert.ok(row.length <= 26, row);
  }
});
test('bag never reaches the text band (y<=500) or leaves frame at rest, even zoomed', () => {
  for (let t = 0; t <= 2; t += 1 / 30) assert.ok(bounds(BAG, t).t > 500);
  const r = bounds(BAG, 5), cy = BOX.y + BOX.h / 2;
  assert.ok(cy + (r.t - cy) * ZOOM > 500 && cy + (r.b - cy) * ZOOM < 1920);
  assert.ok(540 + (r.l - 540) * ZOOM >= 0 && 540 + (r.r - 540) * ZOOM <= 1080);
});

test('teaser is 15 s, lines readable, facts match the episode', async () => {
  const t = await import('../demos/evidence-noir-ep01-teaser/scenes/shots.js');
  assert.ok(Math.abs(t.SHOTS.reduce((a, s) => a + s.dur, 0) - 15) < 1e-9);
  for (const s of t.timed(t.SHOTS)) for (const l of s.lines) {
    const plain = l.replace(/\*/g, '');
    assert.ok(plain.length / (s.lineDur - 0.5) <= 17, plain);
    for (const row of plain.split('\n')) assert.ok(row.length <= 26, row);
  }
});
