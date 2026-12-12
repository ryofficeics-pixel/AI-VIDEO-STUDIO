import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { validate } from '../src/story/validate.js';
import { commitEpisode } from '../src/story/ledger.js';
const load = (p) => JSON.parse(readFileSync(new URL(p, import.meta.url), 'utf8'));
const pilot = () => load('../episodes/ep01-giants-cup/story.json');
const ledger = () => load('../canon/continuity.json');
const bad = (mut) => { const s = pilot(); mut(s); return validate(s, ledger()); };

test('pilot story passes validation', () => { const r = validate(pilot(), ledger()); assert.deepEqual(r.errors, []); assert.ok(r.ok); });
test('late hook fails', () => assert.ok(bad((s) => { s.hook.t = 6; }).errors.some((e) => /first 3 s/.test(e))));
test('greeting opener fails', () => assert.ok(bad((s) => { s.lines[0].text = 'Hello everyone, welcome back!'; }).errors.some((e) => /greeting/.test(e))));
test('narrator before 3 s fails', () => assert.ok(bad((s) => { s.lines.push({ id: 'x', who: 'narrator', t: 1, text: 'Once upon a time.' }); }).errors.some((e) => /before 3 s/.test(e))));
test('unknown character fails', () => assert.ok(bad((s) => { s.cast.push('max'); }).errors.some((e) => /unknown character/.test(e))));
test('overlapping lines fail', () => assert.ok(bad((s) => { s.lines[1].t = s.lines[0].t + 0.2; }).errors.some((e) => /overlaps/.test(e))));
test('non-contiguous beats fail', () => assert.ok(bad((s) => { s.beats[2].t0 += 1; }).errors.some((e) => /contiguous/.test(e))));
test('principle must be named in dialogue', () => assert.ok(bad((s) => { s.principle.name = 'magnet'; }).errors.some((e) => /never named/.test(e))));
test('unknown prop must be introduced', () => assert.ok(bad((s) => { s.props.uses.push('jetpack'); }).errors.some((e) => /jetpack/.test(e))));
test('repeating the last hook type fails', () => {
  const l = commitEpisode(ledger(), pilot()); const s = pilot(); s.id = 'ep02'; s.title = 'Other';
  assert.ok(validate(s, l).errors.some((e) => /hook type/.test(e)));
});
test('commit refuses duplicates and records introduced props', () => {
  const l = commitEpisode(ledger(), pilot()); assert.ok(l.props.includes('espresso-cup')); assert.throws(() => commitEpisode(l, pilot()));
});
