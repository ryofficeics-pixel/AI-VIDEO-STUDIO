// EP11 (pure): density layering and buoyancy. Four liquids stack by density (honey 1.4, syrup 1.2, water 1.0, oil 0.9). A body of mean density ρo
// feels buoyancy ρf(y)·V·G and weight ρo·V·G, plus viscous drag: v' = G(ρf(y)/ρo − 1) − c·v. It settles where ρf = ρo — at an interface.
// Interfaces are smoothed over width W (a thin mixing layer). The cap-boat (with Pip) has ρo = 1.05, then 0.95 after she drops the ballast stone (ρ = 2.5).
import { G } from '../../src/world/sim.js';
export const LAYERS = [{ name: 'honey', y0: 0, y1: 5, rho: 1.4, color: '#D98E04' }, { name: 'syrup', y0: 5, y1: 10, rho: 1.2, color: '#B3202A' }, { name: 'water', y0: 10, y1: 16, rho: 1.0, color: '#3A8DDE' }, { name: 'oil', y0: 16, y1: 21.5, rho: 0.9, color: '#E8D44D' }];
export const SURFACE = 21.5, W = 0.3, DRAG = 3.0, DT = 1 / 240, T_RELEASE = 9, T_BALLAST = 28.5, RHO_CAP = 1.05, RHO_LIGHT = 0.95, RHO_STONE = 2.5;
const sg = (u) => 1 / (1 + Math.exp(-u));
export const rhoF = (y) => { let r = 0.9 * sg((SURFACE - y) / (W * 0.5)); /* oil, air above */ r += (1.0 - 0.9) * sg((16 - y) / W) * sg((SURFACE - y) / (W * 0.5)); r += (1.2 - 1.0) * sg((10 - y) / W); r += (1.4 - 1.2) * sg((5 - y) / W); return r; };
export const CAP = { x: -2.5, z: 5, r: 2.4, h: 0.8 }, STONE = { dx: 3.4, r: 0.55 };
let SIM = null; const STEPS = Math.round(60 / DT) + 1;
function run() {
  const cap = new Float32Array(STEPS), stone = new Float32Array(STEPS); let y = SURFACE + 0.0, v = 0, ys = null, vs = 0, rho = RHO_CAP, floor = 0.55;
  for (let s = 0; s < STEPS; s++) { const t = s * DT;
    if (t >= T_BALLAST && ys === null) { ys = y + CAP.h + STONE.r + 0.1; vs = 0; rho = RHO_LIGHT; }
    if (t >= T_RELEASE) { v += (G * (rhoF(y) / rho - 1) - DRAG * v) * DT; y += v * DT; } cap[s] = y;
    if (ys !== null) { if (ys > floor) { vs += (ys > SURFACE ? -G : G * (rhoF(ys) / RHO_STONE - 1) - DRAG * 0.5 * vs) * DT; ys += vs * DT; if (ys < floor) { ys = floor; vs = 0; } } stone[s] = ys; } else stone[s] = SURFACE + 8;
  } SIM = { cap, stone }; }
const at = (arr, t) => { const f = Math.min(STEPS - 2, Math.max(0, t / DT)), s = Math.floor(f), u = f - s; return arr[s] * (1 - u) + arr[s + 1] * u; };
export const capY = (t) => { if (!SIM) run(); return at(SIM.cap, t); };
export const stoneY = (t) => { if (!SIM) run(); return at(SIM.stone, t); };
export const rhoBody = (t) => (t < T_BALLAST ? RHO_CAP : RHO_LIGHT);
