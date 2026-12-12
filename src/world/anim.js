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
  p.antenna.rotation.x = -0.25 * run + Math.sin(ph * 2) * 0.1; p.tail.rotation.x = -0.5 * run + Math.sin(ph) * 0.2; p.head.rotation.x = -0.05 * run;
}
export function wave(p, t) { p.armR.rotation.z = -2.4 + Math.sin(t * 9) * 0.35; p.armR.rotation.x = 0; }
export function crouchSquash(p, k) { p.hips.position.y -= 0.1 * k; p.torso.scale.set(1 + 0.12 * k, 1 - 0.14 * k, 1 + 0.12 * k); p.legL.rotation.x = p.legR.rotation.x = 0; }
