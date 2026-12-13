// Finite-difference motion context for the acting layer (stateless: pure functions of t, so seeking/snapshots stay exact).
// dyn(f, t) → { v, v1, v2, vn } = [vx, vy, vz, yawRate] now / 0.05 s ago / 0.1 s ago / 0.08 s ahead.
export function dyn(f, t) {
  const P = (u) => f(Math.max(0, u));
  const vel = (u1, u0) => { const a = P(u1), b = P(u0), dt = Math.max(1e-3, u1 - u0); return [(a.x - b.x) / dt, (a.y - b.y) / dt, (a.z - b.z) / dt, ((a.ry || 0) - (b.ry || 0)) / dt]; };
  return { v: vel(t, t - 0.05), v1: vel(t - 0.05, t - 0.1), v2: vel(t - 0.1, t - 0.15), vn: vel(t + 0.08, t) };
}
