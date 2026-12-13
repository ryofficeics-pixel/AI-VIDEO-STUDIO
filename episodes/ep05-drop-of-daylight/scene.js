import { makePip, seg, S } from '../../src/world/sim.js';
import { LENS_R, PIPE_X, PIPE_Y, LID_Y, DROP_R, DROPS, dropY, pool, spotRadius, brightness, FALL_T, landT } from './physics.js';
export const LIDX = -5.5;
export const solids = [
  { id: 'pipe', shape: 'box', x: PIPE_X, z: 3, hx: 0.5, hz: 14, y0: PIPE_Y, h: 1.2, color: '#6B7480', metal: 0.5 },
  { id: 'blockA', shape: 'box', x: -9.5, z: 3, hx: 1, hz: 3, y0: 0, h: 4, color: '#A9754C' },
  { id: 'blockB', shape: 'box', x: -1.5, z: 3, hx: 1, hz: 3, y0: 0, h: 4, color: '#A9754C' },
  { id: 'lid', shape: 'box', x: LIDX, z: 3, hx: 5.2, hz: 3.4, y0: 4, h: 0.3, color: '#BFE6F2', roughness: 0.08 },
  ...DROPS.map((d, i) => ({ id: 'drop' + i, shape: 'cyl', x: PIPE_X, z: 3, r: DROP_R, y0: 0, h: 0.7, invisible: true, move: (t) => { const y = dropY(i, t); return y == null ? { y0: -50 } : { y0: y }; } })),
];
const LIGHT_X = 8;
export const pip = makePip(solids, [
  { t0: 4, t1: 8, kind: 'walk', to: [-1.5, 8.5], mode: 'walk' },
  { t0: 8.6, t1: 9.6, kind: 'hop', to: [-2.0, 3], mode: 'jump', ry: Math.PI * -0.5 },
  { t0: 10, t1: 12, kind: 'walk', to: [-2.0, 3], mode: 'walk' },
  { t0: 28, t1: 31, kind: 'walk', to: [-2.0, 3.8], mode: 'walk' },
  { t0: 36, t1: 37, kind: 'hop', to: [-1.5, 8.5], mode: 'jump' },
  { t0: 37.4, t1: 42, kind: 'walk', to: [-5.5, 14], mode: 'walk' },
  { t0: 42, t1: 60, kind: 'stand', to: [-5.5, 14], mode: 'idle', ry: 0 },
], { x: 2, z: 11, ry: -Math.PI / 2 });
export const moods = [[0, 'worried'], [4, 'curious'], [12, 'determined'], [24, 'happy'], [30, 'surprised'], [40, 'happy'], [52, 'curious']];
export const camera = [
  [0, [6, 6, 30], [-4, 4, 4], 52], [8, [8, 7, 26], [-4, 5, 4], 48], [14, [-2, 6, 24], [-5.5, 5, 3], 42], [22, [6, 7, 24], [-5.5, 3, 3], 46], [32, [4, 5, 22], [-5, 2, 4], 46], [42, [-2, 6, 26], [-5, 3, 8], 50], [60, [0, 9, 28], [-5, 2, 6], 52],
];
export const dim = (t) => 1 - 0.68 * seg(t, 0.3, 0.7) + 0.25 * seg(t, 52, 58);
export function build({ T, sc, std, sh }) {
  const drops = DROPS.map(() => { const m = new T.Mesh(new T.SphereGeometry(DROP_R, 16, 16), new T.MeshStandardMaterial({ color: '#9FDDF5', transparent: true, opacity: 0.85, roughness: 0.05 })); sc.add(m); return m; });
  const lens = new T.Mesh(new T.SphereGeometry(LENS_R, 24, 12, 0, 6.3, 0, 1.5), new T.MeshStandardMaterial({ color: '#BFEAFB', transparent: true, opacity: 0.6, roughness: 0.02 })); lens.position.set(LIDX, LID_Y + 0.3, 3); sc.add(lens);
  const beam = new T.Mesh(new T.CylinderGeometry(1.6, 1.6, 20, 32, 1, true), new T.MeshBasicMaterial({ color: '#FFF3B0', transparent: true, opacity: 0.12, depthWrite: false, blending: T.AdditiveBlending })); beam.position.set(LIDX, 14, 3); sc.add(beam);
  const cone = new T.Mesh(new T.CylinderGeometry(0.3, 1.6, 4, 32, 1, true), new T.MeshBasicMaterial({ color: '#FFF3B0', transparent: true, opacity: 0.25, depthWrite: false, blending: T.AdditiveBlending })); cone.position.set(LIDX, 2, 3); sc.add(cone);
  const spot = new T.Mesh(new T.CircleGeometry(1, 48), new T.MeshBasicMaterial({ color: '#FFF3B0', transparent: true, opacity: 0, depthWrite: false })); spot.rotation.x = -Math.PI / 2; spot.position.set(LIDX, 0.06, 3); sc.add(spot);
  const lamp = new T.PointLight('#FFE9A0', 0, 40); lamp.position.set(LIDX, 3, 3); sc.add(lamp);
  const rc = document.createElement('canvas'); rc.width = rc.height = 256; const g = rc.getContext('2d'); g.strokeStyle = 'rgba(70,38,18,.85)'; g.lineWidth = 14; g.beginPath(); g.arc(128, 128, 110, 0, 6.3); g.stroke();
  const ring = new T.Mesh(new T.PlaneGeometry(9, 9), new T.MeshBasicMaterial({ map: new T.CanvasTexture(rc), transparent: true, opacity: 0, depthWrite: false })); ring.rotation.x = -Math.PI / 2; ring.position.set(-5.5, 0.05, 14); sc.add(ring);
  return { update(t, st) {
    DROPS.forEach((_, i) => { const y = dropY(i, t); drops[i].visible = y != null && t < landT(i); if (y != null) drops[i].position.set(PIPE_X, y + DROP_R, 3); });
    const n = pool(t), lit = S(seg(t, 14, 16)); lens.visible = n > 0; const k = n / 5; lens.scale.set(0.5 + k * 0.5, 0.2 + k * 0.8, 0.5 + k * 0.5);
    const r = spotRadius(n), b = brightness(n); beam.visible = cone.visible = lit > 0 && n > 0;
    spot.scale.set(r, r, 1); spot.material.opacity = (0.15 + 0.8 * b) * lit * (n > 0 ? 1 : 0) * (1 - S(seg(t, 52, 56)) * 0.3); lamp.intensity = 25 * b * lit;
    ring.material.opacity = 0.9 * S(seg(t, 54, 56.5));
  } };
}

export { explainer } from './explainer.js';
