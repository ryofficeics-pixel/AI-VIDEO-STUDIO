import test from 'node:test';
import assert from 'node:assert/strict';
import { pipState, zf, rulerTop, alphaNow, RUL, PENCIL, CUP, PIN, RIB_LEN, PIP_R } from '../episodes/ep01-giants-cup/path.js';
const frames = []; for (let t = 0; t <= 60; t += 1 / 30) frames.push(+t.toFixed(4));
const inRect = (x, z, [x0, x1, z0, z1], pad = PIP_R) => x > x0 - pad && x < x1 + pad && z > z0 - pad && z < z1 + pad;
const fmt = (t, s) => `t=${t}s mode=${s.mode} pos=(${s.x.toFixed(2)},${s.y.toFixed(2)},${s.z.toFixed(2)})`;

test('Pip never passes through the pencil', () => {
  for (const t of frames) { const s = pipState(t); const f = zf(t);
    if (s.y < 1.2 && inRect(s.x, s.z, [PENCIL.tipx, PENCIL.ex, f - PENCIL.r, f + PENCIL.r], PIP_R * 0.8)) assert.fail('inside pencil: ' + fmt(t, s)); }
});
test('Pip never clips into or under the ruler', () => {
  for (const t of frames) { const s = pipState(t); const z0 = RUL.zl, z1 = RUL.zl + RUL.L;
    if (!inRect(s.x, s.z, [RUL.x - RUL.w / 2, RUL.x + RUL.w / 2, z0, z1], 0.15)) continue;
    const top = rulerTop(Math.min(z1, Math.max(z0, s.z)), t);
    if (s.y < top - 0.25) assert.fail(`inside/under ruler (top ${top.toFixed(2)}): ` + fmt(t, s)); }
});
test('Pip never walks into the cup while it sits on the floor', () => {
  for (const t of frames) { if (t < 1.9 || t > 44.8) continue; const s = pipState(t);
    if (s.y < 6 && Math.hypot(s.x, s.z) < CUP.r + PIP_R * 0.7 && !(s.mode === 'push')) assert.fail('inside cup base: ' + fmt(t, s));
    if (s.mode === 'push' && Math.hypot(s.x, s.z) < CUP.r + 0.2) assert.fail('pushing from inside cup: ' + fmt(t, s)); }
});
test('scarf tether is never longer than the scarf while pinned', () => {
  for (const t of frames) { if (t < 1.8 || t > 39.8) continue; const s = pipState(t); const d = Math.hypot(s.x - PIN.x, s.y + 1.3 - PIN.y, s.z - PIN.z);
    if (d > RIB_LEN + 0.05) assert.fail(`tether ${d.toFixed(2)} > ${RIB_LEN}: ` + fmt(t, s)); }
});
test('lever lifts the cup only in the success configuration', () => {
  const lift = (t) => Math.max(0, RUL.py - (zf(t) - RUL.zl) * Math.sin(alphaNow(t)));
  assert.ok(lift(23) < 0.01); assert.ok(lift(39.9) > 1.0);
});

// ---- physics bible (docs/PHYSICS_RULES.md)
import { G } from '../episodes/ep01-giants-cup/path.js';
test('no teleporting: Pip speed ≤ 30 u/s, flight accel = -G on every airborne frame', () => {
  const dt = 1 / 30, AIR = new Set(['jump', 'dance', 'idea', 'cheer', 'flop']);
  let prev = null, prev2 = null;
  for (const t of frames) { const s = pipState(t);
    if (prev) { const v = Math.hypot(s.x - prev.x, s.y - prev.y, s.z - prev.z) / dt; if (v > 30) assert.fail(`speed ${v.toFixed(1)} u/s: ` + fmt(t, s)); }
    if (prev && prev2 && [s, prev, prev2].every((q) => AIR.has(q.mode) && q.y > 1e-3)) {
      const a = (s.y - 2 * prev.y + prev2.y) / (dt * dt); if (Math.abs(a + G) > 0.15 * G) assert.fail(`airborne accel ${a.toFixed(1)} ≠ -${G}: ` + fmt(t, s)); }
    prev2 = prev; prev = s; }
});
