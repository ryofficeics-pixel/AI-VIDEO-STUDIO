import { makePip, seg, S } from '../../src/world/sim.js';
import { LAYERS, SURFACE, CAP, STONE, capY, stoneY, T_RELEASE, T_BALLAST } from './physics.js';
const TX = [-8, 8], TZ = [-1, 11], WALL = 0.3, TH = 24, CZ = (TZ[0] + TZ[1]) / 2;
const PLAT = { x: -13, z: CAP.z, hx: 3, hz: 3 };
export const solids = [
  { id: 'wallL', shape: 'box', x: TX[0] - WALL, z: CZ, hx: WALL, hz: 6.3, y0: 0, h: TH, invisible: true },
  { id: 'wallR', shape: 'box', x: TX[1] + WALL, z: CZ, hx: WALL, hz: 6.3, y0: 0, h: TH, invisible: true },
  { id: 'wallB', shape: 'box', x: 0, z: TZ[0] - WALL, hx: 8.3, hz: WALL, y0: 0, h: TH, invisible: true },
  { id: 'wallF', shape: 'box', x: 0, z: TZ[1] + WALL, hx: 8.3, hz: WALL, y0: 0, h: TH, invisible: true },
  { id: 'plat', shape: 'box', x: PLAT.x, z: PLAT.z, hx: PLAT.hx, hz: PLAT.hz, y0: 0, h: SURFACE, color: '#8E5A34' },
  { id: 'cap', shape: 'cyl', x: CAP.x, z: CAP.z, r: CAP.r, y0: SURFACE - CAP.h / 2, h: CAP.h, invisible: true, move: (t) => ({ y0: capY(t) - CAP.h / 2 }) },
  { id: 'stone', shape: 'cyl', x: CAP.x + CAP.r + 1, z: CAP.z, r: STONE.r, y0: -50, h: STONE.r * 2, invisible: true, move: (t) => (t >= T_BALLAST ? { y0: stoneY(t) - STONE.r } : { y0: -50 }) },
];
export const pip = makePip(solids, [
  { t0: 0, t1: 6.8, kind: 'stand', to: [PLAT.x + 2.4, PLAT.z], mode: 'idle', ry: Math.PI / 2 },
  { t0: 6.8, t1: 8.2, kind: 'hop', to: [CAP.x, CAP.z], mode: 'jump', ry: Math.PI / 2 },
  { t0: 8.2, t1: 60, kind: 'custom', to: [CAP.x, CAP.z], yEnd: SURFACE + 0.4, mode: 'idle', ry: Math.PI / 2, fn: (t) => ({ x: CAP.x, z: CAP.z, y: capY(t) + CAP.h / 2, ry: Math.PI / 2, mode: t > T_BALLAST - 0.8 && t < T_BALLAST + 0.6 ? 'push' : t > 44 ? 'cheer' : 'idle', ph: t * 3, pu: Math.sin(t * 4), rx: 0 }) },
], { x: PLAT.x + 2.4, z: PLAT.z, ry: Math.PI / 2 });
export const moods = [[0, 'curious'], [5, 'determined'], [9, 'worried'], [14, 'surprised'], [20, 'happy'], [28, 'determined'], [31, 'surprised'], [38, 'happy'], [48, 'curious']];
export const camera = [[0, [-6, 16, 48], [-6, 15, CAP.z], 54], [5, [-6, 20, 46], [-6, 19, CAP.z], 52], [7.5, [-5, 24, 44], [-5, 23, CAP.z], 50], [10, [-2, 17, 44], [-2, 17, CAP.z], 52], [24, [-2, 12, 40], [-2, 10, CAP.z], 50], [36, [-2, 14, 42], [-2, 13, CAP.z], 50], [60, [-2, 13, 46], [-2, 12, CAP.z], 54]];
export const bare = true;
export function build({ T, sc, std, sh }) {
  const glass = new T.MeshStandardMaterial({ color: '#CFEFFF', transparent: true, opacity: 0.18, roughness: 0.05, depthWrite: false });
  for (const w of solids.filter((s) => s.id.startsWith('wall'))) { const m = new T.Mesh(new T.BoxGeometry(w.hx * 2, w.h, w.hz * 2), glass); m.position.set(w.x, w.h / 2, w.z); sc.add(m); }
  for (const L of LAYERS) { const m = new T.Mesh(new T.BoxGeometry(TX[1] - TX[0], L.y1 - L.y0, TZ[1] - TZ[0]), new T.MeshStandardMaterial({ color: L.color, transparent: true, opacity: 0.3, roughness: 0.2, depthWrite: false })); m.position.set(0, (L.y0 + L.y1) / 2, CZ); sc.add(m); }
  const capM = sh(new T.Mesh(new T.CylinderGeometry(CAP.r, CAP.r * 0.82, CAP.h, 40), std('#E24A4A', { roughness: 0.4 }))); sc.add(capM);
  const stone = sh(new T.Mesh(new T.IcosahedronGeometry(STONE.r, 1), std('#6B6B72', { roughness: 0.9 }))); sc.add(stone);
  const pts = [[TX[0] - 0.7, TZ[0] - 0.7], [TX[1] + 0.7, TZ[0] - 0.7], [TX[1] + 0.7, TZ[1] + 0.7], [TX[0] - 0.7, TZ[1] + 0.7], [TX[0] - 0.7, TZ[0] - 0.7]].map(([x, z]) => new T.Vector3(x, 16, z));
  const contour = new T.Line(new T.BufferGeometry().setFromPoints(pts), new T.LineBasicMaterial({ color: '#FF9A3C', transparent: true, opacity: 0 })); sc.add(contour);
  return { update(t) { capM.position.set(CAP.x, capY(t), CAP.z); stone.position.set(CAP.x + CAP.r + 1, t >= T_BALLAST ? stoneY(t) : -50, CAP.z); stone.rotation.y = t * 2;
    contour.material.opacity = 1 * S(seg(t, 49, 52)); } };
}

export { explainer } from './explainer.js';
