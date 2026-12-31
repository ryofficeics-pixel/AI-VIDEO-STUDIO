// Table layout and motion, shared by the scene and its physics test (px, degrees, seconds).
export const FRAME = { w: 1080, h: 1920 };
// Bags slide flat on a table: friction gives constant deceleration (GSAP power1.out), horizontal only.
export const BAGS = {
  receipt: { x: 240, y: 460, w: 600, h: 700, fromX: -1100, rot0: -10, rot1: -4, at: 0.3, dur: 1.0 },
  watch: { x: 280, y: 1250, w: 520, h: 500, fromX: 1100, rot0: 10, rot1: 5, at: 3.0, dur: 1.0 },
};
export function pose(b, t) {
  const p = Math.min(1, Math.max(0, (t - b.at) / b.dur)); const e = 1 - (1 - p) ** 2;
  return { dx: b.fromX * (1 - e), rot: b.rot0 + (b.rot1 - b.rot0) * e };
}
/** Axis-aligned bounds of the rotated bag at time t. */
export function bounds(b, t) {
  const { dx, rot } = pose(b, t); const a = Math.abs(rot) * Math.PI / 180;
  const w = b.w * Math.cos(a) + b.h * Math.sin(a), h = b.h * Math.cos(a) + b.w * Math.sin(a);
  const cx = b.x + b.w / 2 + dx, cy = b.y + b.h / 2;
  return { l: cx - w / 2, r: cx + w / 2, t: cy - h / 2, b: cy + h / 2 };
}
