// Procedural motion helpers for the Pip rig. Call resetPose() first each frame, then layer motions.
export const ease = { smooth: (x) => { x = Math.min(1, Math.max(0, x)); return x * x * (3 - 2 * x); }, clamp01: (x) => Math.min(1, Math.max(0, x)) };
export const lerp = (a, b, k) => a + (b - a) * k;
export function resetPose(p) {
  p.hips.position.set(0, 0.34, 0); p.hips.rotation.set(0, 0, 0); p.torso.rotation.set(0, 0, 0); p.torso.scale.set(1, 1, 1);
  p.head.rotation.set(0, 0, 0); p.armL.rotation.set(0, 0, 0.25); p.armR.rotation.set(0, 0, -0.25);
  p.legL.rotation.set(0, 0, 0); p.legR.rotation.set(0, 0, 0); p.antenna.rotation.set(0, 0, 0); p.tail.rotation.set(0, 0, 0);
}
export function idle(p, t) {
  p.torso.scale.y = 1 + Math.sin(t * 2.2) * 0.02; p.antenna.rotation.z = Math.sin(t * 3) * 0.12; p.head.rotation.z = Math.sin(t * 1.3) * 0.04;
  const b = (t % 3.2); p.updateFace({ eyeOpen: b > 3.05 ? 0.1 : p.face.eyeOpen });
}
export function walk(p, ph, amp = 1, run = 0) {
  const s = Math.sin(ph);
  p.legL.rotation.x = s * 0.75 * amp; p.legR.rotation.x = -s * 0.75 * amp;
  p.armL.rotation.x = -s * 0.9 * amp - run * 0.5; p.armR.rotation.x = s * 0.9 * amp - run * 0.5;
  p.hips.position.y = 0.34 + Math.abs(Math.cos(ph)) * 0.07 * amp; p.torso.rotation.x = 0.14 * run;
  p.antenna.rotation.x = -0.25 * run + Math.sin(ph * 2 - 0.9) * 0.16; p.tail.rotation.x = -0.5 * run + Math.sin(ph - 0.7) * 0.3; p.head.rotation.x = -0.05 * run;
  p.torso.rotation.y = s * (0.14 + 0.1 * run) * amp; p.head.rotation.y = -s * 0.08 * amp; p.hips.rotation.y = -s * 0.1 * amp; p.hips.rotation.z = Math.cos(ph) * 0.05 * amp; p.torso.rotation.z = -Math.cos(ph) * 0.04 * amp; p.head.rotation.z = Math.cos(ph) * 0.03 * amp;
}
export function wave(p, t) { p.armR.rotation.z = -2.4 + Math.sin(t * 9) * 0.35; p.armR.rotation.x = 0; }
export function crouchSquash(p, k) { p.hips.position.y -= 0.1 * k; p.torso.scale.set(1 + 0.12 * k, 1 - 0.14 * k, 1 + 0.12 * k); p.legL.rotation.x = p.legR.rotation.x = 0; }

// Agility layer (additive, after the mode pose): lean into motion, roll in turns, twist, stretch in the air, anticipation + landing squash, antenna/tail follow-through.
// st.dyn comes from dyn.js; without it (stills, old callers) only the idle weight-shift is applied. Never moves the root, so physics/clearance are untouched.
const cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export function agile(p, st, t) {
  const d = st.dyn; p.hips.rotation.z += Math.sin(t * 0.9) * 0.02; p.head.rotation.z += Math.sin(t * 1.7 + 1) * 0.03;
  if (!d) return;
  const ry = st.ry || 0, fx = Math.sin(ry), fz = Math.cos(ry), [vx, vy, vz, yr] = d.v;
  const fwd = vx * fx + vz * fz, lat = vx * fz - vz * fx, grounded = Math.abs(vy) < 3 && !(st.y > 0.06 && Math.abs(vy) > 1);
  const lean = cl(fwd / 14) * 0.24, roll = cl(lat / 10, -1, 1) * 0.16 + cl(yr * Math.abs(fwd) / 30, -1, 1) * 0.12;
  p.torso.rotation.x += lean; p.torso.rotation.z += roll; p.head.rotation.x -= lean * 0.6; p.head.rotation.z -= roll * 0.5;
  // vertical: stretch while rising/falling, squash on impact, crouch before take-off (scale only: feet never leave their contact)
  const air = cl(Math.abs(vy) / 14), land = grounded ? cl(Math.max(0, -d.v1[1], -d.v2[1]) / 18) : 0, wind = grounded ? cl(d.vn[1] / 16) : 0;
  const sy = 1 + 0.14 * air - 0.2 * land - 0.12 * wind, sxz = 1 - 0.06 * air + 0.12 * land + 0.08 * wind;
  p.torso.scale.x *= sxz; p.torso.scale.y *= sy; p.torso.scale.z *= sxz;
  if (!grounded) { p.armL.rotation.z += 0.3 * air; p.armR.rotation.z -= 0.3 * air; p.legL.rotation.x += 0.35 * air * (vy > 0 ? -1 : 1); p.legR.rotation.x -= 0.2 * air; }
  p.antenna.rotation.x -= cl(fwd / 12) * 0.5; p.antenna.rotation.z -= cl(lat / 10, -1, 1) * 0.4; p.antenna.rotation.x += cl(vy / 14, -1, 1) * -0.3;
  p.tail.rotation.x -= cl(fwd / 12) * 0.6; p.tail.rotation.z += cl(lat / 10, -1, 1) * 0.5;
}
