// EP01 scripted motion (pure math, no THREE) — shared by episode.html and test/ep01-path.test.js (collision checks).
import { ease, lerp } from '../../src/world/anim.js';
export const S = ease.smooth, cl = ease.clamp01, seg = (t, a, b) => cl((t - a) / (b - a));
export const RUL = { x: -2.5, zl: 4.4, L: 15, w: 3, py: 1.0 };           // ruler (lever) — load end tucked under cup base edge, runs along +z
export const PENCIL = { x: -2.0, half: 3.5, ex: 2.3, tipx: -6.7, r: 0.5 }; // pivot pencil lies along x; ex/tipx = full x extent
export const CUP = { r: 5.45 };                                           // base footprint incl. flare
export const PIN = { x: 3.6, y: 0.12, z: 3.4 }, RIB_LEN = 17.2;           // scarf pinned under cup base edge
export const PIPX = 3.6, PUSHX = 0.5, PIP_R = 0.55;
export const zf = (t) => 13.4 - 5 * S(seg(t, 34.4, 37.2));               // pivot z (load arm a = zf - zl: 9 → 4)
export const alpha0 = (t) => Math.asin(RUL.py / (zf(t) - RUL.zl));        // rest tilt: load end on floor, effort end up
export function alphaNow(t) {
  const a0 = alpha0(t), dn = -0.0906;
  if (t >= 39.55 && t < 40.5) return lerp(a0, dn, S(seg(t, 39.62, 39.8)));
  if (t >= 40.5 && t < 41.0) return lerp(dn, a0, S(seg(t, 40.5, 40.8)));
  return a0;
}
export const rulerTop = (z, t) => RUL.py + 0.35 + (z - zf(t)) * Math.tan(alphaNow(t));
export const THUMPS = [[1.8, 1.0], [7.0, 0.35], [24.4, 0.45], [40.9, 0.3], [42.5, 0.9], [56.2, 0.7], [58.0, 1.1]];
const ZF = 17.4; // effort-end standing z
const along = (p, u) => { // polyline → point; p = [[x,z],...], u in 0..1
  const n = p.length - 1, k = Math.min(n - 1, Math.floor(u * n)), v = u * n - k; return [lerp(p[k][0], p[k + 1][0], v), lerp(p[k][1], p[k + 1][1], v)];
};
export function pipState(t) { // → {x,y,z,ry,rx,mode,...}
  const Z0 = PIN.z + RIB_LEN - 0.2; // 18.8: scarf goes taut here
  if (t < 1.8) return { x: PIPX, y: 0, z: lerp(8.5, Z0, t / 1.8), ry: 0, mode: 'runscared', ph: t * 17 };
  if (t < 3.0) { const u = S(seg(t, 1.8, 2.5)), v = S(seg(t, 2.4, 3.0)); return { x: PIPX, y: 0.45 * u * (1 - v), z: Z0 - 2.0 * u, ry: 0, rx: -1.45 * u * (1 - v), mode: 'flop' }; }
  if (t < 7.2) { const p = Math.max(0, Math.sin((t - 4.5) * 4.2)); const pulling = t > 4.5 && t < 6.2; return { x: PIPX, y: 0, z: 16.6 + (pulling ? 1.0 * p : 0.3 * Math.sin(t * 2)), ry: 0, rx: pulling ? -0.3 * p : 0, mode: t < 4.5 ? 'tugidle' : (t < 6.2 ? 'pull' : 'tired'), p }; }
  if (t < 9.2) return { x: PIPX, y: 0, z: 16.6, ry: lerp(0, Math.PI, S(seg(t, 7.3, 8.0))), mode: 'startled' };
  if (t < 12.8) { const w = seg(t, 8.9, 10.8); return { x: PIPX, y: 0, z: lerp(16.6, 5.3, S(w)), ry: Math.PI, rx: 0, mode: w < 1 ? 'walk' : 'push', ph: t * 11, pu: Math.sin(t * 5) }; }
  if (t < 16.4) { const w = seg(t, 12.9, 14.2); return { x: PIPX, y: 0, z: lerp(5.3, 16.4, S(w)), ry: lerp(Math.PI, 0, S(seg(t, 12.9, 13.5))), mode: w < 1 ? 'walkback' : 'look', ph: t * 9 }; }
  if (t < 17.8) { const u = seg(t, 16.4, 17.2); return { x: PIPX, y: Math.max(0, 1.6 * 4 * u * (1 - u)), z: 16.4, ry: 0, mode: 'idea' }; }
  if (t < 19.0) { const u = S(seg(t, 17.8, 19.0)); return { x: lerp(PIPX, 0.3, u), y: 0, z: lerp(16.4, ZF + 0.6, u), ry: 0, mode: 'walk', ph: t * 10 }; }
  if (t < 19.8) { const h = seg(t, 19.0, 19.8); return { x: lerp(0.3, RUL.x, S(h)), y: lerp(0, rulerTop(ZF, t), S(h)) + Math.sin(h * 3.14) * 1.6, z: lerp(ZF + 0.6, ZF, h), ry: 0, mode: 'jump' }; }
  if (t < 25.2) { // on ruler, failing attempts (cup does not move)
    const j1 = seg(t, 20.0, 20.75), j2 = seg(t, 21.4, 22.2); const jy = (j1 > 0 && j1 < 1 ? 2.6 * 4 * j1 * (1 - j1) : 0) + (j2 > 0 && j2 < 1 ? 3.4 * 4 * j2 * (1 - j2) : 0);
    const air = (j1 > 0 && j1 < 1) || (j2 > 0 && j2 < 1);
    return { x: RUL.x, y: rulerTop(ZF, t) + jy, z: ZF, ry: 0, mode: t < 22.4 ? (air ? 'jump' : 'crouch') : (t < 24 ? 'lookdown' : 'sit'), c: (t > 19.8 && t < 20.0) || (t > 21.2 && t < 21.4) ? 1 : 0 };
  }
  if (t < 33.4) return { x: RUL.x, y: rulerTop(ZF, t), z: ZF, ry: 0, mode: t < 29 ? 'sit' : 'lookside' };
  if (t < 34.4) { const u = S(seg(t, 33.4, 34.3)), h = seg(t, 33.4, 33.9); return { x: lerp(RUL.x, PUSHX, S(h)), y: lerp(rulerTop(ZF, t), 0, S(h)) + Math.sin(h * 3.14) * 1.2, z: lerp(ZF, zf(34.4) + 0.95, u), ry: Math.PI, mode: h < 1 ? 'jump' : 'walk', ph: t * 10 }; }
  if (t < 37.4) return { x: PUSHX, y: 0, z: zf(t) + 0.95, ry: Math.PI, mode: 'push', pu: 1, ph: t * 8 };
  if (t < 38.2) { const u = S(seg(t, 37.4, 38.1)); return { x: PUSHX, y: 0, z: lerp(zf(t) + 0.95, ZF + 0.6, u), ry: 0, mode: 'walkback', ph: t * 12 }; }
  if (t < 39.55) { const hop = seg(t, 38.2, 38.8), j = seg(t, 39.05, 39.55); const yb = rulerTop(ZF, t);
    return { x: lerp(PUSHX, RUL.x, S(hop)), y: hop < 1 ? lerp(0, yb, S(hop)) + Math.sin(hop * 3.14) * 1.8 : yb + 2.8 * Math.sin(j * 3.14), z: lerp(ZF + 0.6, ZF, hop), ry: 0, mode: hop < 1 || j > 0 ? 'jump' : 'crouch', c: j <= 0 && hop >= 1 ? 1 : 0 }; }
  if (t < 40.5) return { x: RUL.x, y: rulerTop(ZF, t), z: ZF, ry: 0, mode: 'land' };
  if (t < 41.1) { const u = seg(t, 40.5, 41.1); return { x: lerp(RUL.x, PIPX, S(u)), y: lerp(rulerTop(ZF, t), 0, S(u)) + 3.0 * 4 * u * (1 - u), z: ZF, ry: 0, mode: 'jump' }; }
  if (t < 43.0) return { x: PIPX, y: Math.abs(Math.sin((t - 41.1) * 6)) * 0.6, z: ZF, ry: (t - 41.1) * 6.0, mode: 'dance' };
  if (t < 44.6) { const u = S(seg(t, 43.0, 43.9)); return { x: PIPX, y: 0, z: lerp(ZF, 19.5, u), ry: 0, mode: u < 1 ? 'run' : 'hide', ph: t * 18 }; }
  if (t < 49.4) return { x: PIPX, y: 0, z: 19.5, ry: 0, mode: 'hide' };
  if (t < 53.0) { const u = seg(t, 49.4, 51.8); const [x, z] = along([[PIPX, 19.5], [4.4, 14], [4.4, 3], [1.0, 1.5]], S(u)); return { x, y: 0, z, ry: Math.PI, mode: u < 1 ? 'walk' : 'lookup', ph: t * 7 }; }
  if (t < 56.4) return { x: 1.0, y: Math.max(0, Math.sin(seg(t, 53.4, 54.0) * 3.14) * 1.2), z: 1.5, ry: Math.PI + (t > 53.4 && t < 54.4 ? (t - 53.4) * 6.28 : 0), mode: t < 54.6 ? 'cheer' : 'idle2' };
  return { x: 1.0, y: 0, z: 1.5, ry: 0, mode: t < 57.4 ? 'lookup' : 'duck' };
}
