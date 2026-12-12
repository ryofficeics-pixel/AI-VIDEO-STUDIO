// EP06 (pure): rolling without slipping down an incline. a = G·sinθ/(1+k), k = I/(m r²): solid disc ½, thin hoop 1.
// Centre path c(s) = c0 + s(cosθ, −sinθ), s = ½at². On the felt pad a rolling-resistance decel D stops the roll: s = v t − ½ D t². ω = v/r (no slip).
// Energy: ½mv²(1+k) = m G Δh at the slope bottom.
import { G } from '../../src/world/sim.js';
export const SLOPE_L = 30, TOP = { x: -14, y: 4 }, TH = Math.asin(4 / SLOPE_L), D = 10, WALL_X = 33, CHOCK_R = 0.3;
export const BOT = { x: TOP.x + SLOPE_L * Math.cos(TH), y: 0 };
export const ROLLS = [
  { id: 'spool', r: 1.0, k: 0.5, z: 1.5, t0: 14, color: '#C9955B' }, { id: 'tape', r: 1.6, k: 1.0, z: 4.5, t0: 14, color: '#E24A4A' },
  { id: 'wheel', r: 1.6, k: 0.5, z: 8, t0: 38, color: '#6FA8DC' }, { id: 'washer', r: 1.0, k: 1.0, z: 11.5, t0: 38, color: '#B0B7BF' }];
export const acc = (k) => G * Math.sin(TH) / (1 + k);
export const slopeY = (x) => TOP.y - (x - TOP.x) * Math.tan(TH);
const nrm = { x: Math.sin(TH), y: Math.cos(TH) };
export const slideEnd = (i) => { const a = acc(ROLLS[i].k), tE = Math.sqrt(2 * SLOPE_L / a), v = a * tE; return { tE, v, pad: v * v / (2 * D) }; };
export function roll(i, t) {
  const R = ROLLS[i], a = acc(R.k), tt = Math.max(0, t - R.t0), { tE, v: vE, pad } = slideEnd(i);
  const c0 = { x: TOP.x + R.r * nrm.x, y: TOP.y + R.r * nrm.y }, cL = { x: c0.x + SLOPE_L * Math.cos(TH), y: c0.y - SLOPE_L * Math.sin(TH) };
  let s, v, x, y, onSlope = tt <= tE;
  if (onSlope) { s = 0.5 * a * tt * tt; v = a * tt; x = c0.x + s * Math.cos(TH); y = c0.y - s * Math.sin(TH); }
  else { const u = Math.min(tt - tE, vE / D); v = Math.max(0, vE - D * (tt - tE)); const d = vE * u - 0.5 * D * u * u; s = SLOPE_L + d; x = cL.x + d; y = R.r; }
  return { x, y, z: R.z, spin: s / R.r, v, onSlope };
}
export const finishTime = (i) => ROLLS[i].t0 + slideEnd(i).tE;
// chock (pencil piece, radius CHOCK_R) holding roll i on the slope, touching it; pulled away along +z during [t0−1, t0−0.2]
export const chock = (i) => { const R = ROLLS[i], d = { x: Math.cos(TH), y: -Math.sin(TH) }, uu = Math.sqrt((R.r + CHOCK_R) ** 2 - (R.r - CHOCK_R) ** 2), c0 = { x: TOP.x + R.r * nrm.x, y: TOP.y + R.r * nrm.y };
  return { x: c0.x + d.x * uu - nrm.x * (R.r - CHOCK_R), y: c0.y + d.y * uu - nrm.y * (R.r - CHOCK_R), z: R.z }; };
export const chockZ = (i, t) => { const R = ROLLS[i], u = Math.min(1, Math.max(0, (t - (R.t0 - 1)) / 0.8)); return R.z + 9 * u * u * (3 - 2 * u); };
