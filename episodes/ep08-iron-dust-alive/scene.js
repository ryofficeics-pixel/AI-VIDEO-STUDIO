import { makePip, seg, S } from '../../src/world/sim.js';
import { MAG, magPos, REACH, needlesPos, N, needleAngle, lineAt, lineLength } from './physics.js';
const REL = 22, WALK0 = 25;                                   // wand released (magnet set down) at 22 s
const lift = (t) => 4.2 * (1 - S(seg(t, REL - 2, REL)));    // magnet is held up on the wand until it is set down at REL
export const solids = [
  { id: 'magnet', shape: 'box', x: MAG.x, z: MAG.z, hx: MAG.hx, hz: MAG.hz, y0: 0, h: MAG.h, invisible: true, move: (t) => { const m = magPos(t); return { x: m.x, z: m.z, y0: t < REL ? lift(t) : 0 }; } },
  { id: 'wand', shape: 'box', x: 0, z: 4.25, hx: 0.3, hz: 3.6, y0: -50, h: 0.6, invisible: true, move: (t) => (t >= REL + 0.4 ? { y0: 0 } : { y0: -50 }) },
];
const ROAD_T0 = 35, ROAD_T1 = 35 + lineLength / 4.2;       // constant walking speed 4.2 u/s along the dipole line
const sp = lineAt(0), ep = lineAt(1);
export const pip = makePip(solids, [
  { t0: 0, t1: REL, kind: 'custom', mode: 'push', fn: (t) => { const m = magPos(t), a = magPos(t + 0.15), b = magPos(t - 0.15), mv = Math.hypot(a.x - b.x, a.z - b.z) / 0.3 > 0.25; return { x: m.x + REACH.x, y: 0, z: m.z + REACH.z, ry: Math.PI, mode: mv ? 'walk' : 'push', ph: t * 9, pu: Math.sin(t * 8), rx: 0 }; } },
  { t0: REL, t1: 26, kind: 'stand', to: [0, 10.2], mode: 'idle', ry: Math.PI },
  { t0: 26, t1: 29, kind: 'walk', to: [7, 8], mode: 'walk', ry: 1.4 },
  { t0: 29, t1: 35, kind: 'walk', to: [sp.x + 0.5, sp.z + 0.4], mode: 'walk', ry: Math.PI },
  { t0: 35, t1: ROAD_T1, kind: 'custom', to: [ep.x, ep.z], yEnd: 0, ry: -1.2, mode: 'walk', fn: (t) => { const u = (t - ROAD_T0) / (ROAD_T1 - ROAD_T0), q = lineAt(Math.min(1, Math.max(0, u))), q2 = lineAt(Math.min(1, u + 0.01)); return { x: q.x, z: q.z, y: 0, ry: Math.atan2(q2.x - q.x, q2.z - q.z) + (u >= 1 ? 0 : 0), mode: 'walk', ph: t * 10, pu: 0, rx: 0 }; } },
  { t0: ROAD_T1, t1: 60, kind: 'stand', mode: 'lookup', ry: Math.PI },
], { x: -9, z: 17.5, ry: Math.PI });
export { ROAD_T0, ROAD_T1 };
export const moods = [[0, 'surprised'], [5, 'curious'], [16, 'happy'], [24, 'determined'], [36, 'excited'], [ROAD_T1, 'surprised'], [52, 'curious']];
export const camera = [[0, [-8, 17, 31], [-8, 1, 6], 54], [3, [-8, 17, 31], [-8, 1, 6], 54], [16, [6, 17, 31], [6, 1, 6], 54], [24, [0, 15, 29], [0, 1, 6], 52], [34, [4, 14, 27], [2, 0.5, 6], 50], [42, [0, 16, 26], [0, 0.5, 4], 52], [60, [0, 18, 28], [0, 0.5, 4], 54]];
export const bare = true;
export function build({ T, sc, std, sh }) {
  const geo = new T.BoxGeometry(1.3, 0.12, 0.12), im = new T.InstancedMesh(geo, new T.MeshStandardMaterial({ color: '#2b2b30', roughness: 0.6, metalness: 0.4 }), N); sc.add(im);
  const mag = new T.Group(); const red = sh(new T.Mesh(new T.BoxGeometry(MAG.hx, MAG.h, MAG.hz * 2), std('#C8312B'))), blue = sh(new T.Mesh(new T.BoxGeometry(MAG.hx, MAG.h, MAG.hz * 2), std('#2B6CD9')));
  red.position.set(MAG.hx / 2, MAG.h / 2, 0); blue.position.set(-MAG.hx / 2, MAG.h / 2, 0); mag.add(red, blue); sc.add(mag);
  const wandM = sh(new T.Mesh(new T.BoxGeometry(0.5, 0.5, 1), std('#F2C14E'))); sc.add(wandM);
  const pts = Array.from({ length: 61 }, (_, i) => { const q = lineAt(i / 60); return new T.Vector3(q.x, 0.15, q.z); });
  const road = new T.Group(); const dm = new T.MeshBasicMaterial({ color: '#FFF6B0', transparent: true, opacity: 0 }); for (const v of pts) { const d = new T.Mesh(new T.SphereGeometry(0.22, 8, 8), dm); d.position.copy(v); road.add(d); } road.material = dm; sc.add(road);
  const rc = document.createElement('canvas'); rc.width = rc.height = 256; const g2 = rc.getContext('2d'); g2.strokeStyle = 'rgba(70,38,18,.85)'; g2.lineWidth = 14; g2.beginPath(); g2.arc(128, 128, 110, 0, 6.3); g2.stroke();
  const ring = new T.Mesh(new T.PlaneGeometry(9, 9), new T.MeshBasicMaterial({ map: new T.CanvasTexture(rc), transparent: true, opacity: 0, depthWrite: false })); ring.rotation.x = -Math.PI / 2; ring.position.set(0, 0.05, 2.2); sc.add(ring);
  const m4 = new T.Matrix4(), q = new T.Quaternion(), pos = new T.Vector3(), one = new T.Vector3(1, 1, 1), up = new T.Vector3(0, 1, 0);
  return { update(t, st) {
    for (let n = 0; n < N; n++) { q.setFromAxisAngle(up, -needleAngle(n, t)); pos.set(needlesPos[n].x, 0.07, needlesPos[n].z); m4.compose(pos, q, one); im.setMatrixAt(n, m4); } im.instanceMatrix.needsUpdate = true;
    const m = magPos(t), ly = t < REL ? lift(t) : 0; mag.position.set(m.x, ly, m.z);
    // wand: from Pip's hand (held at 1.3) to the magnet's top while held; lies on the floor after it is set down
    if (t < REL + 0.4) { const hy = t < REL ? 1.3 : 0.3, my = (t < REL ? ly : 0) + MAG.h * 0.6, L = Math.hypot(st.z - m.z, hy - my); wandM.position.set(m.x, (hy + my) / 2, (m.z + st.z) / 2); wandM.scale.set(1, 1, L); wandM.rotation.x = Math.atan2(hy - my, st.z - m.z) * -1 + 0; wandM.visible = true; } else { wandM.visible = true; wandM.position.set(0, 0.3, 4.25); wandM.scale.set(1, 1, 7.2); wandM.rotation.x = 0; }
    road.material.opacity = 0.7 * S(seg(t, 28, 31)) * (1 - S(seg(t, 52, 54)));
    ring.material.opacity = 0.9 * S(seg(t, ROAD_T1, ROAD_T1 + 2));
  } };
}

export { explainer } from './explainer.js';
