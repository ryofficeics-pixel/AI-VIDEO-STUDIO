import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { parseLine, segmentKey } from '../src/voice/markup.js';
const cfg = JSON.parse(readFileSync(new URL('../config/voice.json', import.meta.url)));
test('plain line → one neutral segment', () => { const s = parseLine({ id: 'a', text: 'Hello there.' }, cfg); assert.equal(s.length, 1); assert.equal(s[0].emotion, 'neutral'); });
test('inline tags split segments with pauses and emphasis', () => {
  const s = parseLine({ id: 'b', text: '[whisper]Shh, listen...[/] [pause 0.5] [excited 1]We did *really*!', emotion: 'warm' }, cfg);
  assert.deepEqual(s.map((x) => x.emotion), ['whisper', 'excited']); assert.equal(s[1].pauseBefore, 0.5); assert.match(s[1].text, /REALLY!/);
});
test('intensity scales params between neutral and preset', () => {
  const lo = parseLine({ id: 'c', text: 'Wow!', emotion: 'excited', intensity: 0.1 }, cfg)[0].params, hi = parseLine({ id: 'c', text: 'Wow!', emotion: 'excited', intensity: 1 }, cfg)[0].params;
  assert.ok(hi.exaggeration > lo.exaggeration && hi.pace > lo.pace);
});
test('unknown tag throws', () => assert.throws(() => parseLine({ id: 'd', text: '[angryish]no' }, cfg), /unknown emotion/));
test('segment key changes only when its inputs change', () => {
  const a = parseLine({ id: 'e', text: 'One.', emotion: 'sad' }, cfg)[0], b = parseLine({ id: 'e', text: 'One.', emotion: 'sad' }, cfg)[0], c = parseLine({ id: 'e', text: 'One!', emotion: 'sad' }, cfg)[0];
  assert.equal(segmentKey(a, 'x', 'v'), segmentKey(b, 'x', 'v')); assert.notEqual(segmentKey(a, 'x', 'v'), segmentKey(c, 'x', 'v'));
});
