// Generic episode physics: static/moving solids, Pip track DSL, ballistic hops, and the checker behind docs/PHYSICS_RULES.md.
// Pure JS (no THREE) — used by episode scene modules (render) and by tests (collision / physics gates).
import { ease, lerp } from './anim.js';
export const G = 40, PIP_R = 1.0, PIP_H = 1.7, MAX_SPEED = 30;
export const S = ease.smooth, cl = ease.clamp01, seg = (t, a, b) => cl((t - a) / (b - a));
export const arcH = (T) => G * T * T / 8;
export const fly = (u, T, y0, y1) => lerp(y0, y1, u) + arcH(T) * 4 * u * (1 - u); // parabola, accel −G (u linear in time)
export const fall = (h, t) => Math.max(0, h - 0.5 * G * t * t);                     // free fall from height h at time t after release
export const fallTime = (h) => Math.sqrt(2 * h / G);
export const bounceY = (tau, vImp, e = 0.12) => { let v = vImp * e; while (v > 4) { const T = 2 * v / G; if (tau < T) return v * tau - 0.5 * G * tau * tau; tau -= T; v *= e; } return 0; };

// Solid: { id, shape:'box'|'cyl', x, z, hx, hz | r, y0, h, move?: (t)=>({x,z,y0}) }  — footprint + vertical extent. `top` may be overridden (tilted lever).
export const at = (s, t) => ({ ...s, ...(s.move ? s.move(t) : {}) });
export const topAt = (s, x, z, t) => { const q = at(s, t); return q.top ? q.top(x, z, t) : q.y0 + q.h; };
export const inside = (s, x, z, t, pad = 0) => { const q = at(s, t); return q.shape === 'cyl' ? Math.hypot(x - q.x, z - q.z) < q.r + pad : Math.abs(x - q.x) < q.hx + pad && Math.abs(z - q.z) < q.hz + pad; };
export const supportY = (solids, x, z, t, fromY = Infinity, pad = 0) => { // highest solid top under (x,z) not above fromY+0.3; floor = 0
  let y = 0; for (const s of solids) if (!s.nosupport && inside(s, x, z, t, pad)) { const tp = topAt(s, x, z, t); if (tp <= fromY + 0.3 && tp > y) y = tp; } return y;
};

// Pip track: ordered beats; each beat {t0,t1,kind,to:[x,z],mode,ry,...}. kinds: stand | walk (ease) | hop (ballistic, lands on support at target) | fall | custom(fn)
export function makePip(solids, beats, start) {
  const bs = [...beats].sort((a, b) => a.t0 - b.t0); let cur = { x: start.x, z: start.z, y: supportY(solids, start.x, start.z, 0), ry: start.ry || 0 };
  const plan = bs.map((b) => { // resolve start/end states in order
    const from = { ...cur }; const to = b.to ? { x: b.to[0], z: b.to[1] } : { x: from.x, z: from.z };
    const yEnd = b.yEnd ?? (b.kind === 'custom' ? from.y : supportY(solids, to.x, to.z, b.t1, 99));
    const rec = { ...b, from, to, yEnd }; cur = { x: to.x, z: to.z, y: yEnd, ry: b.ry ?? from.ry }; return rec;
  });
  const first = plan[0]; 
  return function state(t) {
    let b = plan.find((p) => t >= p.t0 && t < p.t1);
    if (!b) { // before first beat / in a gap / after last beat: hold the previous beat's end state
      const prev = [...plan].reverse().find((p) => p.t1 <= t);
      b = prev ? { kind: 'stand', mode: prev.endMode || prev.mode, from: { x: prev.to.x, z: prev.to.z, y: prev.yEnd, ry: prev.ry ?? prev.from.ry }, to: prev.to, yEnd: prev.yEnd, t0: prev.t1, t1: Infinity, ry: prev.ry }
        : { kind: 'stand', mode: 'idle', from: first.from, to: [first.from.x, first.from.z], yEnd: first.from.y, t0: 0, t1: first.t0, ry: first.from.ry };
      if (!prev) b.to = { x: first.from.x, z: first.from.z };
    }
    if (b.kind === 'custom') return { ...b.fn(t, b), mode: b.mode };
    const u = seg(t, b.t0, b.t1), T = b.t1 - b.t0, f = b.from;
    const base = { ry: b.ry ?? f.ry, mode: b.mode, ph: t * (b.rate || 10) };
    if (b.kind === 'hop') return { ...base, x: lerp(f.x, b.to.x, u), z: lerp(f.z, b.to.z, u), y: fly(u, T, f.y, b.yEnd), mode: b.mode || 'jump', air: true, fid: b.t0 };
    if (b.kind === 'walk') { const e = b.linear ? u : S(u); return { ...base, x: lerp(f.x, b.to.x, e), z: lerp(f.z, b.to.z, e), y: supportY(solids, lerp(f.x, b.to.x, e), lerp(f.z, b.to.z, e), t, f.y + 0.2) }; }
    return { ...base, x: b.to.x ?? f.x, z: b.to.z ?? f.z, y: b.kind === 'stand' ? (b.yEnd ?? f.y) : f.y, ...(b.extra ? b.extra(t, u) : {}) };
  };
}

// ---- checker (returns list of violations; empty = pass)
export function checkPip(state, solids, { t0 = 0, t1 = 60, fps = 30, ignore = {}, tolerance = 0.15 } = {}) {
  const v = [], dt = 1 / fps; let p1 = null, p2 = null;
  for (let t = t0; t <= t1; t += dt) {
    const s = state(t), tag = (m) => `${m} @t=${t.toFixed(2)}s mode=${s.mode} pos=(${s.x.toFixed(2)},${s.y.toFixed(2)},${s.z.toFixed(2)})`;
    if (s.y < -0.02) v.push(tag('below floor'));
    for (const o of solids) { if (ignore[o.id]?.(t, s)) continue; const q = at(o, t); if (!inside(o, s.x, s.z, t, PIP_R * 0.8)) continue;
      const top = topAt(o, s.x, s.z, t); if (s.y < top - 0.25 && s.y + PIP_H > q.y0 + 0.05) v.push(tag(`inside solid '${o.id}' (top ${top.toFixed(2)})`)); }
    if (p1) { const sp = Math.hypot(s.x - p1.x, s.y - p1.y, s.z - p1.z) / dt; if (sp > MAX_SPEED) v.push(tag(`speed ${sp.toFixed(1)} u/s (teleport)`)); }
    if (p1 && p2 && s.air && p1.air && p2.air && s.fid === p1.fid && p1.fid === p2.fid) { const a = (s.y - 2 * p1.y + p2.y) / (dt * dt); if (Math.abs(a + G) > tolerance * G) v.push(tag(`airborne accel ${a.toFixed(1)} ≠ −${G}`)); }
    p2 = p1; p1 = s;
  }
  return v.slice(0, 12);
}
