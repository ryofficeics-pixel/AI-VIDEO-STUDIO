import test from 'node:test';
import assert from 'node:assert/strict';
import { forge, forgeMany, PRINCIPLES } from '../src/story/ideas.js';
test('forge is deterministic and valid', () => { assert.deepEqual(forge(5), forge(5)); const f = forge(9); assert.ok(f.principle.name && f.twist && f.hookType); });
test('forge never repeats a used principle', () => { const used = PRINCIPLES.slice(1).map((p) => p[0]); for (const f of forgeMany(20, 3, used)) assert.equal(f.principle.name, PRINCIPLES[0][0]); });
test('forge throws when all principles used', () => assert.throws(() => forge(1, PRINCIPLES.map((p) => p[0]))));
