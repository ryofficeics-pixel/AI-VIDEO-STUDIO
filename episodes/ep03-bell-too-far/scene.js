import { makePip, seg, S } from '../../src/world/sim.js';
import { L, PIVOT, BELL_X, BOB_R, bobPos, theta, pullPose, bellHitTime } from './physics.js';
const PX = -8.8;                                  // Pip's standing x (pulls a side thread toward −x)
export const solids = [
  { id: 'col', shape: 'cyl', x: 0, z: -4.6, r: 0.8, y0: 0, h: PIVOT.y, color: '#8B8F99', metal: 0.5 },
  { id: 'beam', shape: 'box', x: 0, z: -2.3, hx: 0.5, hz: 2.8, y0: PIVOT.y, h: 0.8, color: '#F2C14E' },
  { id: 'bell', shape: 'cyl', x: BELL_X, z: 0, r: 1.2, y0: 0, h: 2.6, taper: 0.7, color: '#C9CED6', metal: 0.7, roughness: 0.25, move: (t) => ({ ry: 0 }) },
  { id: 'bob', shape: 'cyl', x: 0, z: 0, r: BOB_R, y0: 0, h: 0.8, color: '#E4503C', move: (t) => { const b = bobPos(t); return { x: b.x, y0: b.y - 0.4 }; } },
];
const pose = (t) => ({ x: PX, y: 0, z: 0, ry: Math.PI / 2, mode: pullPose(t) ? 'pull' : (t < 12 || (t > 24 && t < 34) ? 'tired' : 'idle2'), p: pullPose(t) ? 1 : 0, rx: pullPose(t) ? -0.15 : 0 });
export const pip = makePip(solids, [
  { t0: 0, t1: 50.2, kind: 'custom', fn: (t) => pose(t), mode: 'pull' },
  { t0: 50.4, t1: 51.0, kind: 'hop', to: [PX, 0], mode: 'jump', ry: Math.PI / 2 },
  { t0: 51.0, t1: 53.0, kind: 'stand', mode: 'dance', rate: 9 },
  { t0: 53.0, t1: 60, kind: 'stand', mode: 'lookup', ry: Math.PI / 2 },
], { x: PX, z: 0, ry: Math.PI / 2 });
export const moods = [[0, 'determined'], [3, 'worried'], [11, 'sad'], [24, 'determined'], [33, 'sad'], [34.5, 'determined'], [46, 'surprised'], [49.2, 'happy'], [53, 'surprised'], [57, 'happy']];
export const camera = [
  [0, [-1, 4.5, 36], [-0.5, 3.4, 0], 50], [2.5, [-6, 3.2, 17], [-8, 1.6, 0], 42], [8, [-5, 3.4, 19], [-5, 2.6, 0], 44], [12, [-1, 4.5, 36], [-0.5, 3.4, 0], 50],
  [24, [-3, 3.6, 24], [-5, 2.4, 0], 46], [30, [-1, 4.5, 36], [-0.5, 3.4, 0], 50], [34, [-4, 3.8, 22], [-6, 2.6, 0], 46], [44, [0, 4, 30], [0, 3.2, 0], 48], [48.2, [5, 3.2, 20], [5, 3, 0], 40],
  [50, [-1, 4.5, 36], [-0.5, 3.4, 0], 50], [53, [-1, 7, 34], [0, 5, 0], 52], [60, [-1, 5.5, 32], [-0.5, 4, 0], 50],
];
export const shake = (t) => (t > 53 ? 0.12 * Math.min(1, (t - 53) / 2) : 0);
export function build({ T, sc, std, sh }) {
  const mat = new T.MeshBasicMaterial({ color: '#2b2b2b' });
  const thread = new T.Mesh(new T.CylinderGeometry(0.04, 0.04, 1, 6), mat), pullT = new T.Mesh(new T.CylinderGeometry(0.05, 0.05, 1, 6), new T.MeshBasicMaterial({ color: '#7FD8C8' }));
  sc.add(thread, pullT);
  const link = (m, ax, ay, bx, by) => { const dx = bx - ax, dy = by - ay, len = Math.hypot(dx, dy); m.scale.set(1, len, 1); m.position.set((ax + bx) / 2, (ay + by) / 2, 0); m.rotation.set(0, 0, -Math.atan2(dx, dy)); };
  const shadow = new T.Mesh(new T.PlaneGeometry(30, 7), new T.MeshBasicMaterial({ color: '#10080a', transparent: true, opacity: 0, depthWrite: false })); shadow.rotation.x = -Math.PI / 2; shadow.position.set(0, 0.05, 6); sc.add(shadow);
  return { update(t, st) {
    const b = bobPos(t); link(thread, PIVOT.x, PIVOT.y, b.x, b.y + 0.4);
    pullT.visible = pullPose(t) > 0; link(pullT, PX + 0.8, 1.1, b.x - 0.8, b.y);
    shadow.position.x = -40 + 40 * S(seg(t, 52.2, 53.6)); shadow.material.opacity = 0.45 * (t > 52.2 ? 1 : 0) * (1 - seg(t, 58, 59.5));
  } };
}

export { explainer } from './explainer.js';
