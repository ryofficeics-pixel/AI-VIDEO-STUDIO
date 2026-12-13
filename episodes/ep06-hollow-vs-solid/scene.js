import { makePip, seg, S } from '../../src/world/sim.js';
import { ROLLS, roll, chock, chockZ, TH, TOP, BOT, SLOPE_L, WALL_X, CHOCK_R, slopeY } from './physics.js';
const MIDX = (TOP.x + BOT.x) / 2, MIDY = (TOP.y + BOT.y) / 2;
export const solids = [
  { id: 'wall', shape: 'box', x: WALL_X + 0.5, z: 7, hx: 0.5, hz: 8, y0: 0, h: 4, color: '#8B6B4A' },
  { id: 'ramp', shape: 'box', x: MIDX, z: 6.5, hx: SLOPE_L / 2, hz: 7.5, y0: -2, h: 2, invisible: true, top: (x, z) => (x >= TOP.x && x <= BOT.x ? slopeY(x) : x < TOP.x ? TOP.y : 0) },
  ...ROLLS.map((R, i) => ({ id: R.id, shape: 'cyl', x: 0, z: R.z, r: R.r, y0: 0, h: 2 * R.r, invisible: true, move: (t) => { const q = roll(i, t); return { x: q.x, y0: q.y - R.r }; } })),
];
const PULL = (t) => { const T0 = 14, T1 = 38; const a = S(seg(t, T0 - 1, T0 - 0.2)), b = S(seg(t, T1 - 1, T1 - 0.2)); return Math.max(a, b * (t > 30 ? 1 : 0)); };
export const pip = makePip(solids, [
  { t0: 0, t1: 4, kind: 'walk', to: [-15.5, 19], mode: 'walk', ry: Math.PI },
  { t0: 4, t1: 12, kind: 'stand', mode: 'idle', ry: Math.PI },
  { t0: 12, t1: 14, kind: 'walk', to: [-15.5, 22], mode: 'push', ry: Math.PI, linear: true },
  { t0: 14, t1: 30, kind: 'walk', to: [-2, 21], mode: 'walk', ry: Math.PI / 2 },
  { t0: 30, t1: 36, kind: 'walk', to: [-15.5, 21], mode: 'walk', ry: Math.PI },
  { t0: 36, t1: 38, kind: 'walk', to: [-15.5, 24], mode: 'push', ry: Math.PI, linear: true },
  { t0: 38, t1: 60, kind: 'walk', to: [10, 20], mode: 'walk', ry: Math.PI / 2 },
], { x: -10, z: 18, ry: Math.PI });
export const moods = [[0, 'curious'], [4, 'happy'], [14, 'worried'], [19, 'surprised'], [24, 'sad'], [30, 'determined'], [40, 'surprised'], [46, 'happy'], [56, 'curious']];
const follow = (a, b, t) => { const p = roll(a, t), q = roll(b, t), x = (p.x + q.x) / 2, y = (p.y + q.y) / 2; return [t, [x, 6.5, 36], [x, Math.max(1.6, y * 0.7), (p.z + q.z) / 2], 52]; };
export const camera = [
  [0, [-9, 8, 28], [-12, 4.5, 6], 50], [12, [-10, 7, 24], [-12, 4.5, 7], 46],
  ...[13.8, 14.8, 15.8, 16.8, 17.8, 18.8, 20, 22].map((t) => follow(0, 1, t)),
  [30, [6, 8, 34], [8, 2.5, 8], 54], [36.5, [-10, 7, 24], [-12, 4.5, 8], 46],
  ...[37.8, 38.8, 39.8, 40.8, 41.8, 42.8, 44, 46].map((t) => follow(2, 3, t)),
  [52, [12, 8, 34], [10, 2.5, 8], 54], [60, [2, 9, 34], [-4, 3, 8], 54],
];
export const bare = true;
export function build({ T, sc, std, sh }) {
  const ramp = sh(new T.Mesh(new T.BoxGeometry(SLOPE_L + 8, 0.6, 15), std('#5B7FA8', { roughness: 0.6 }))); ramp.position.set(MIDX - 4 * Math.cos(TH) * 0, MIDY - 0.3, 6.5); ramp.rotation.z = TH * -1; ramp.scale.x = 1; sc.add(ramp);
  const ramp0 = ramp; // visual book: thick board aligned to slopeY
  ramp.geometry = new T.BoxGeometry(SLOPE_L, 0.6, 15); ramp.position.set(MIDX - 0.3 * Math.sin(TH), MIDY - 0.3 * Math.cos(TH), 6.5); ramp.rotation.z = -TH;
  const pad = sh(new T.Mesh(new T.BoxGeometry(WALL_X - BOT.x, 0.1, 15), std('#B5485F', { roughness: 1 }))); pad.position.set((WALL_X + BOT.x) / 2, 0.05, 6.5); sc.add(pad);
  const legs = sh(new T.Mesh(new T.BoxGeometry(SLOPE_L * Math.cos(TH), 0.5, 15), std('#6B4F32'))); legs.visible = false;
  const rolls = ROLLS.map((R, i) => { const g = new T.Group(), m = sh(new T.Mesh(new T.CylinderGeometry(R.r, R.r, 1.6, 40), std(R.color, { roughness: 0.5 }))); m.rotation.x = Math.PI / 2; g.add(m);
    const hub = R.k >= 1 ? new T.Mesh(new T.CylinderGeometry(R.r * 0.7, R.r * 0.7, 1.7, 40), new T.MeshStandardMaterial({ color: '#2a2018' })) : null; if (hub) { hub.rotation.x = Math.PI / 2; g.add(hub); }
    const mark = new T.Mesh(new T.BoxGeometry(R.r * 0.25, R.r * 1.6, 1.62), new T.MeshBasicMaterial({ color: '#FFFFFF' })); mark.position.y = 0; g.add(mark); sc.add(g); return { g, mark }; });
  const chocks = ROLLS.map(() => { const m = sh(new T.Mesh(new T.CylinderGeometry(CHOCK_R, CHOCK_R, 1.6, 16), std('#F0C040'))); m.rotation.x = Math.PI / 2; sc.add(m); return m; });
  const str = ROLLS.map(() => sc.add(new T.Line(new T.BufferGeometry().setFromPoints([new T.Vector3(), new T.Vector3()]), new T.LineBasicMaterial({ color: '#f5f0e0' }))) && sc.children[sc.children.length - 1]);
  const rc = document.createElement('canvas'); rc.width = rc.height = 256; const g2 = rc.getContext('2d'); g2.strokeStyle = 'rgba(70,38,18,.85)'; g2.lineWidth = 14; g2.beginPath(); g2.arc(128, 128, 110, 0, 6.3); g2.stroke();
  const ring = new T.Mesh(new T.PlaneGeometry(9, 9), new T.MeshBasicMaterial({ map: new T.CanvasTexture(rc), transparent: true, opacity: 0, depthWrite: false })); ring.rotation.x = -Math.PI / 2; ring.position.set(-17, 4.05, 6.5); sc.add(ring);
  return { update(t, st) {
    rolls.forEach(({ g, mark }, i) => { const q = roll(i, t); g.position.set(q.x, q.y, q.z); g.rotation.z = -q.spin; });
    ROLLS.forEach((R, i) => { const c = chock(i), z = chockZ(i, t); chocks[i].position.set(c.x, c.y, z); chocks[i].visible = t < R.t0 + 0.5; });
    ROLLS.forEach((R, i) => { const c = chock(i), z = chockZ(i, t), pos = str[i].geometry.attributes.position; const ph = z > R.z + 8.5 ? 1 : 1; pos.setXYZ(0, c.x, c.y, z); pos.setXYZ(1, st.x, 1.4, st.z); pos.needsUpdate = true; str[i].visible = t >= R.t0 - 2 && t < R.t0 + 0.5; });
    ring.material.opacity = 0.9 * S(seg(t, 54, 56.5));
  } };
}

export { explainer } from './explainer.js';
