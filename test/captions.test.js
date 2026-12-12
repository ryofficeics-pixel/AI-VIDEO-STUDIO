import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync, existsSync } from 'node:fs';
import { captionWindows, overlaps, cleanText } from '../src/story/captions.js';
test('tags stripped from captions', () => assert.equal(cleanText('[whisper 1]Hide! [urgent]*Hide!*'), 'Hide! Hide!'));
test('captions never overlap (synthetic long holds)', () => {
  const lines = [{ id: 'a', who: 'pip', t: 0, text: 'one two three four five six seven' }, { id: 'b', who: 'pip', t: 1.5, text: 'x y z' }];
  const w = captionWindows(lines, { a: { duration: 4 }, b: { duration: 1 } }); assert.deepEqual(overlaps(w), []); assert.ok(w[0].out < 1.5);
});
for (const d of readdirSync(new URL('../episodes', import.meta.url))) {
  const sp = new URL(`../episodes/${d}/story.json`, import.meta.url); if (!existsSync(sp)) continue;
  test(`${d}: captions never overlap (measured dur)`, () => { const s = JSON.parse(readFileSync(sp)); const timing = Object.fromEntries(s.lines.map((l) => [l.id, { duration: l.dur ?? 2 }])); assert.deepEqual(overlaps(captionWindows(s.lines, timing)), []); });
}
