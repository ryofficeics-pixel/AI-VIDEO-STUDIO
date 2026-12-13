import { makePip, seg, S } from '../../src/world/sim.js';
import { N, L, R, PIVOT_Y, X, Y, theta, REL, rest, heldUntil } from './physics.js';
const Z = 5, PX = -10.8;
export const solids = [
  { id: 'postL', shape: 'box', x: -9.5, z: Z - 3, hx: 0.5, hz: 0.5, y0: 0, h: PIVOT_Y + 0.5, color: '#8B6B4A' },
  { id: 'postR', shape: 'box', x: 9.5, z: Z - 3, hx: 0.5, hz: 0.5, y0: 0, h: PIVOT_Y + 0.5, color: '#8B6B4A' },
  { id: 'beam', shape: 'box', x: 0, z: Z - 3, hx: 10.5, hz: 0.6, y0: PIVOT_Y, h: 1, color: '#A9754C' },
  ...Array.from({ length: N }, (_, i) => ({ id: 'ball' + i, shape: 'cyl', x: rest(i), z: Z, r: R, y0: 0, h: 2 * R, invisible: true, move: (t) => { const th = theta(i, t); return { x: X(i, th), y0: Y(th) - R }; } })),
];
export const pip = makePip(solids, [
  { t0: 0, t1: 2.2, kind: 'custom', to: [PX, Z], yEnd: 0, mode: 'push', ry: Math.PI / 2, fn: () => ({ x: PX, y: 0, z: Z, ry: Math.PI / 2, mode: 'push', ph: 0, pu: 0, rx: 0 }) },
  { t0: 2.2, t1: 22, kind: 'stand', to: [PX, Z], mode: 'idle', ry: Math.PI / 2 },
  { t0: 22, t1: 26, kind: 'custom', to: [PX, Z], yEnd: 0, mode: 'push', ry: Math.PI / 2, fn: () => ({ x: PX, y: 0, z: Z, ry: Math.PI / 2, mode: 'push', ph: 0, pu: 0, rx: 0 }) },
  { t0: 26, t1: 38, kind: 'stand', to: [PX, Z], mode: 'idle', ry: Math.PI / 2 },
  { t0: 38, t1: 42, kind: 'custom', to: [PX, Z], yEnd: 0, mode: 'push', ry: Math.PI / 2, fn: () => ({ x: PX, y: 0, z: Z, ry: Math.PI / 2, mode: 'push', ph: 0, pu: 0, rx: 0 }) },
  { t0: 42, t1: 60, kind: 'stand', to: [PX, Z], mode: 'idle', ry: Math.PI / 2 },
], { x: PX, z: Z, ry: Math.PI / 2 });
export const moods = [[0, 'determined'], [2.4, 'surprised'], [8, 'curious'], [20, 'determined'], [27, 'surprised'], [38, 'happy'], [44, 'surprised'], [52, 'curious']];
export const camera = [[0, [-3, 9, 40], [-3, 5, Z], 50], [30, [-3, 9, 40], [-3, 5, Z], 50], [60, [-2, 10, 42], [-2, 5, Z], 52]];
export const bare = true;
export function build({ T, sc, std, sh }) {
  const balls = Array.from({ length: N }, (_, i) => { const m = sh(new T.Mesh(new T.SphereGeometry(R, 32, 24), std('#C9CED6', { metalness: 0.85, roughness: 0.18 }))); sc.add(m); return m; });
  const strs = Array.from({ length: N * 2 }, () => { const l = new T.Line(new T.BufferGeometry().setFromPoints([new T.Vector3(), new T.Vector3()]), new T.LineBasicMaterial({ color: '#E8E8E8' })); sc.add(l); return l; });
  const thread = new T.Line(new T.BufferGeometry().setFromPoints([new T.Vector3(), new T.Vector3()]), new T.LineBasicMaterial({ color: '#F5E9C8' })); sc.add(thread);
  const rc = document.createElement('canvas'); rc.width = rc.height = 256; const g2 = rc.getContext('2d'); g2.strokeStyle = 'rgba(70,38,18,.85)'; g2.lineWidth = 14; g2.beginPath(); g2.arc(128, 128, 110, 0, 6.3); g2.stroke();
  const ring = new T.Mesh(new T.PlaneGeometry(10, 10), new T.MeshBasicMaterial({ map: new T.CanvasTexture(rc), transparent: true, opacity: 0, depthWrite: false })); ring.rotation.x = -Math.PI / 2; ring.position.set(0, 0.05, Z); sc.add(ring);
  return { update(t, st) {
    for (let i = 0; i < N; i++) { const th = theta(i, t), x = X(i, th), y = Y(th); balls[i].position.set(x, y, Z);
      for (const [k, dz] of [[0, -3], [1, 0]]) { const pos = strs[i * 2 + k].geometry.attributes.position; pos.setXYZ(0, rest(i), PIVOT_Y, Z + (k ? -3 : -3) + (k ? 0 : 0) + (k ? 0 : 0)); pos.setXYZ(1, x, y, Z); pos.needsUpdate = true; strs[i * 2 + k].visible = k === 0; } }
    const h = heldUntil(t) || REL.find((r) => t >= r.t - 2 && t < r.t); const on = (REL.some((r) => t < r.t && t >= r.t - 2) || t < REL[0].t); const th0 = theta(0, t);
    thread.visible = on; const pos = thread.geometry.attributes.position; pos.setXYZ(0, X(0, th0), Y(th0), Z); pos.setXYZ(1, st.x + 0.9, 1.3, st.z); pos.needsUpdate = true;
    ring.material.opacity = 0.9 * S(seg(t, 52, 55));
  } };
}

export { explainer } from './explainer.js';
