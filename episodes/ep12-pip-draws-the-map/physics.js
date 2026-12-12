// EP12 (pure): the map. Ten ring clues (EP02–EP11) sit on a spiral around the Nook; the EP01 cup ring encloses all of them (radius R_CUP).
// Pip walks the rings in order at constant speed (pausing PAUSE s at each to ink it) and ends at the Nook's door. Her chalk trail is exactly her path.
export const R_CUP = 38, R_RING = 11, NRING = 10, PAUSE = 0.5, SPEED = 6, T_START = 9, NOOK = { x: 0, z: 0, hx: 2.4, hz: 2.4, h: 3.4 }, DOOR = { x: 0, z: 4.6 };
export const ringPos = (k) => { const th = 0.6 + k * 0.9, r = 25 - k * 1.5; return { x: r * Math.cos(th), z: r * Math.sin(th) }; };
export const WAY = [...Array.from({ length: NRING }, (_, k) => ringPos(k)), { x: -5.5, z: 5.5 }, DOOR];
const legs = []; let t = T_START; for (let i = 0; i < WAY.length; i++) { const a = WAY[i]; legs.push({ i, arrive: t, depart: t + (i < NRING ? PAUSE : 0), at: a }); if (i + 1 < WAY.length) { const b = WAY[i + 1], d = Math.hypot(b.x - a.x, b.z - a.z); t += (i < NRING ? PAUSE : 0) + d / SPEED; } }
export const LEGS = legs; export const T_END = legs[legs.length - 1].arrive;
export function pipPath(t) {
  if (t <= LEGS[0].depart) return { ...LEGS[0].at, moving: false, i: 0 };
  for (let i = 0; i < LEGS.length - 1; i++) { const a = LEGS[i], b = LEGS[i + 1]; if (t >= a.depart && t <= b.arrive) { const u = (t - a.depart) / (b.arrive - a.depart); return { x: a.at.x + (b.at.x - a.at.x) * u, z: a.at.z + (b.at.z - a.at.z) * u, moving: true, i, hx: b.at.x - a.at.x, hz: b.at.z - a.at.z }; }
    if (t > b.arrive && t < b.depart) return { ...b.at, moving: false, i: i + 1 }; }
  return { ...LEGS[LEGS.length - 1].at, moving: false, i: LEGS.length - 1 };
}
export const trailLen = (t) => { let s = 0, p = pipPath(T_START); for (let u = T_START; u < t; u += 1 / 30) { const q = pipPath(u); s += Math.hypot(q.x - p.x, q.z - p.z); p = q; } return s; };
