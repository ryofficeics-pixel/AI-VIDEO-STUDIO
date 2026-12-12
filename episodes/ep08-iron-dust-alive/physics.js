// EP08 (pure): iron filings are little compass needles. A magnet (point dipole, axis +x) at M(t) exerts a torque: each needle's axis angle obeys
// θ' = −½ κ(r)·sin(2(θ − θ_B)), κ(r) = K·min(1, (R0/r)³) (field ∝ 1/r³). Orientation is an axis (mod π). Needles do not translate (floor friction).
// Field lines of a dipole: r = L sin²φ (φ measured from the axis). Pip's road follows one such line.
export const K = 7, R0 = 5, DT = 1 / 120, NX = 11, NZ = 11, SPX = 2.8, SPZ = 2.6, X0 = -14, Z0 = -7;
export const MAG = { x: 0, z: 0, hx: 2.2, hz: 1.2, h: 2.4 };
export const MAG_PATH = [[0, -9, 8], [3, -9, 8], [16, 8, 8], [22, 0, 0], [60, 0, 0]];     // wand magnet position [t, x, z]
export const REACH = { x: 0, z: 9.5 };
const ss = (u) => u * u * (3 - 2 * u);
export const magPos = (t) => { let i = 0; while (i < MAG_PATH.length - 2 && t > MAG_PATH[i + 1][0]) i++; const [t0, x0, z0] = MAG_PATH[i], [t1, x1, z1] = MAG_PATH[i + 1], u = ss(Math.min(1, Math.max(0, (t - t0) / (t1 - t0)))); return { x: x0 + (x1 - x0) * u, z: z0 + (z1 - z0) * u }; };
export const needlesPos = []; for (let i = 0; i < NX; i++) for (let j = 0; j < NZ; j++) { const x = X0 + i * SPX + ((j % 2) * SPX) / 2, z = Z0 + j * SPZ; if (Math.abs(x) < MAG.hx + 1.1 && Math.abs(z) < MAG.hz + 1.1) continue; needlesPos.push({ x, z }); }
export const N = needlesPos.length;
// dipole field direction angle at (x,z) relative to the magnet at m, axis +x: B ∝ 3(m̂·r̂)r̂ − m̂
export function fieldAngle(x, z, m) { const dx = x - m.x, dz = z - m.z, r2 = dx * dx + dz * dz, c = (3 * dx) / r2; return Math.atan2(c * dz, c * dx - 1); }
const wrapPi = (a) => { a = ((a % Math.PI) + Math.PI) % Math.PI; return a; };   // axis angle in [0, π)
export const dist = (x, z, m) => Math.hypot(x - m.x, z - m.z);
let table = null; const STEPS = Math.round(60 / DT) + 1;
const rnd = (i) => { const s = Math.sin(i * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
function build() { table = new Float32Array(N * STEPS); for (let n = 0; n < N; n++) { let th = rnd(n) * Math.PI; const p = needlesPos[n]; for (let s = 0; s < STEPS; s++) { table[n * STEPS + s] = th; const m = magPos(s * DT), r = Math.max(1.5, dist(p.x, p.z, m)), k = K * Math.min(1, (R0 / r) ** 3), tb = fieldAngle(p.x, p.z, m);
  let d = th - tb; d = ((d + Math.PI / 2) % Math.PI + Math.PI) % Math.PI - Math.PI / 2; th += -0.5 * k * Math.sin(2 * d) * DT * 2; } } }
export const needleAngle = (n, t) => { if (!table) build(); const f = t / DT, s = Math.min(STEPS - 2, Math.max(0, Math.floor(f))), u = f - s; return table[n * STEPS + s] * (1 - u) + table[n * STEPS + s + 1] * u; };
export const axisErr = (a, b) => { let d = a - b; d = ((d + Math.PI / 2) % Math.PI + Math.PI) % Math.PI - Math.PI / 2; return Math.abs(d); };
// Pip's road: dipole line r = L sin²φ around the resting magnet (z ≥ 0 side), from the N end (+x) over the top to the S end (−x)
export const L = 14, PHI0 = 0.62;
export const lineAt = (u) => { const phi = PHI0 + (Math.PI - 2 * PHI0) * u, r = L * Math.sin(phi) ** 2; return { x: r * Math.cos(phi), z: r * Math.sin(phi), phi }; };
export const lineLength = (() => { let s = 0, p = lineAt(0); for (let i = 1; i <= 2000; i++) { const q = lineAt(i / 2000); s += Math.hypot(q.x - p.x, q.z - p.z); p = q; } return s; })();
