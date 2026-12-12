// EP04 herd model (pure): N dust bunnies hop (ballistic, accel −G) toward the charged ruler tip when electrostatic pull beats a threshold.
// Pull ∝ q(t)/d² (Coulomb-like); step length = min(MAXSTEP, K·pull); bunnies keep SEP from each other, STOP from the tip. Deterministic.
import { G, fly, arcH } from '../../src/world/sim.js';
export const N = 6, BR = 0.7, HOP_T = 0.5, EPOCH = 0.85, MAXSTEP = 3.4, STOP = 2.4, SEP = 1.8, K = 14, Q_TH = 0.12;
export const PEN = { x0: -18, x1: -8, z0: 0, z1: 10, wall: 0.25, wh: 3.2, roofY: 3.2 };    // U-shaped pen (open toward +x), roof (matchbox lid) on top
// charge q(t): rubbing on felt (0..2.2 s) charges, then decays slowly; recharged by rubbing again at 20–21.5 (Pip strokes ruler)
export const q = (t) => { const rub = (a, b) => Math.max(0, Math.min(1, (t - a) / (b - a))); let c = t < 2.2 ? rub(0, 2.2) : Math.max(0.35, 1 - (t - 2.2) * 0.03);
  if (t >= 20 && t < 21.5) c = Math.max(c, rub(20, 21.5)); else if (t >= 21.5 && t < 46) c = Math.max(0.55, 1 - (t - 21.5) * 0.012); else if (t >= 46) c = Math.max(0, 0.7 - (t - 46) * 0.2); return c; };
// attractor (ruler tip on the floor) path — Pip carries it; scripted waypoints: [t, x, z]
export const REACH = 9;  // ruler length: Pip stands REACH east of the tip (tip is held high over the herd)
export const TIP = [[0, 0, 5], [4, 0, 5], [12, 0, 5], [22, -2, 5.5], [30, -7, 5], [38, -13, 5], [60, -13, 5]];
export const tip = (t) => { let i = 0; while (i < TIP.length - 2 && t > TIP[i + 1][0]) i++; const [t0, x0, z0] = TIP[i], [t1, x1, z1] = TIP[i + 1], u = Math.min(1, Math.max(0, (t - t0) / (t1 - t0))), s = u * u * (3 - 2 * u); return { x: x0 + (x1 - x0) * s, z: z0 + (z1 - z0) * s }; };
const START = [[3, -4], [2, 9], [-3, 11], [5, 2], [-4, -6], [6, 8]];
// Herd scheduler: events processed in global time order. A hop is accepted only if its whole parabolic path keeps ≥ MIN_D from every
// other bunny's (already scheduled) trajectory and stays out of the pen walls; otherwise alternative headings are tried, else the bunny waits.
const MIN_D = 2 * BR * 1.1, WALLS = [[PEN.x0 - 0.1, PEN.x0 + 2 * PEN.wall + 0.1, PEN.z0 - 0.6, PEN.z1 + 0.6], [PEN.x0, PEN.x1, PEN.z0 - 0.6, PEN.z0 + 0.1], [PEN.x0, PEN.x1, PEN.z1 - 0.1, PEN.z1 + 0.6]];
const inWall = (x, z) => WALLS.some(([x0, x1, z0, z1]) => x > x0 - BR && x < x1 + BR && z > z0 - BR && z < z1 + BR);
export const hops = (() => {
  const B = START.map(([x, z], i) => ({ start: { x, z }, list: [], at: 0.4 + i * 0.17, cur: { x, z } }));
  const posAt = (b, t) => { let p = b.start; for (const h of b.list) { if (t >= h.t1) p = h.to; else if (t >= h.t0) { const u = (t - h.t0) / HOP_T; return { x: h.from.x + (h.to.x - h.from.x) * u, z: h.from.z + (h.to.z - h.from.z) * u }; } else break; } return p; };
  const free = (i, from, to, t0) => { for (let k = 0; k <= 10; k++) { const u = k / 10, tt = t0 + u * HOP_T, x = from.x + (to.x - from.x) * u, z = from.z + (to.z - from.z) * u; if (inWall(x, z)) return false; for (let j = 0; j < N; j++) if (j !== i) { const o = posAt(B[j], tt); if (Math.hypot(o.x - x, o.z - z) < MIN_D) return false; } } return true; };
  const ev = []; for (let ep = 0; ep < 80; ep++) for (let i = 0; i < N; i++) ev.push([B[i].at + ep * EPOCH, i]); ev.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  for (const [t, i] of ev) {
    if (t > 58) continue; const b = B[i], c = b.cur, a = tip(t), qq = q(t); let gx = a.x, gz = a.z;
    if (c.x > PEN.x1 + 0.5 && a.x < PEN.x1) gz = Math.min(PEN.z1 - 2, Math.max(PEN.z0 + 2, a.z));   // outside the pen heading in: aim through the open side
    const dx = gx - c.x, dz = gz - c.z, d = Math.hypot(dx, dz), dTip = Math.hypot(a.x - c.x, a.z - c.z); if (qq < Q_TH || dTip < STOP + 0.05) continue;
    const pull = qq * 60 / (dTip * dTip), step = Math.min(MAXSTEP, K * pull, dTip - STOP, d); if (step < 0.4) continue;
    for (const ang of [0, 0.5, -0.5, 1.0, -1.0, 1.6, -1.6]) { const ca = Math.cos(ang), sa = Math.sin(ang), to = { x: c.x + (dx / d * ca - dz / d * sa) * step, z: c.z + (dx / d * sa + dz / d * ca) * step };
      if (Math.hypot(a.x - to.x, a.z - to.z) < STOP - 0.3 && ang) continue; if (free(i, c, to, t)) { b.list.push({ t0: t, t1: t + HOP_T, from: { ...c }, to }); b.cur = to; break; } }
  }
  return B.map((b) => ({ start: b.start, list: b.list }));
})();
export const bunnyPos = (i, t) => { const H = hops[i]; let pos = { ...H.start }, y = 0; for (const h of H.list) { if (t >= h.t1) pos = { ...h.to }; else if (t >= h.t0) { const u = (t - h.t0) / HOP_T; return { x: h.from.x + (h.to.x - h.from.x) * u, z: h.from.z + (h.to.z - h.from.z) * u, y: fly(u, HOP_T, 0, 0), air: true }; } else break; } return { ...pos, y, air: false }; };
