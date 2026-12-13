import { makePip, seg, S } from '../../src/world/sim.js';
import { R_CUP, R_RING, NRING, NOOK, DOOR, ringPos, LEGS, T_END, pipPath } from './physics.js';
export const solids = [{ id: 'nook', shape: 'box', x: NOOK.x, z: NOOK.z, hx: NOOK.hx, hz: NOOK.hz, y0: 0, h: NOOK.h, color: '#C98B4B' }];
export const pip = makePip(solids, [
  { t0: 0, t1: LEGS[0].arrive, kind: 'stand', to: [LEGS[0].at.x, LEGS[0].at.z], mode: 'idle', ry: Math.PI },
  { t0: LEGS[0].arrive, t1: T_END, kind: 'custom', to: [DOOR.x, DOOR.z], yEnd: 0, mode: 'walk', ry: 0, fn: (t) => { const p = pipPath(t); const ry = p.moving ? Math.atan2(p.hx, p.hz) : (p.ry ?? 0); return { x: p.x, z: p.z, y: 0, ry: p.moving ? ry : Math.atan2(-p.x, -p.z), mode: p.moving ? 'walk' : 'push', ph: t * 10, pu: Math.sin(t * 8), rx: 0 }; } },
  { t0: T_END, t1: 60, kind: 'stand', to: [DOOR.x, DOOR.z], mode: 'cheer', ry: Math.PI },
], { x: LEGS[0].at.x, z: LEGS[0].at.z, ry: Math.PI });
export const moods = [[0, 'determined'], [9, 'curious'], [20, 'happy'], [30, 'excited'], [40, 'surprised'], [T_END, 'happy'], [52, 'surprised']];
const cam = (t, i) => { const a = LEGS[i].at; return [t, [a.x * 0.6, 18, a.z * 0.6 + 26], [a.x * 0.8, 0, a.z * 0.8], 54]; };
export const camera = [[0, [10, 20, 40], [18, 0, 12], 54], ...LEGS.slice(0, NRING).map((l, i) => cam(l.arrive, i)), [T_END, [0, 20, 22], [0, 1, 0], 52], [T_END + 3, [0, 24, 26], [0, 1, 0], 54], [56, [0, 70, 46], [0, 0, 0], 56], [60, [0, 78, 40], [0, 0, 0], 58]];
export const bare = true;
export function build({ T, sc, std, sh }) {
  const ringTex = (col) => { const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'); g.strokeStyle = col; g.lineWidth = 12; g.beginPath(); g.arc(128, 128, 112, 0, 6.3); g.stroke(); return new T.CanvasTexture(c); };
  const rings = Array.from({ length: NRING }, (_, k) => { const p = ringPos(k), m = new T.Mesh(new T.PlaneGeometry(R_RING * 2, R_RING * 2), new T.MeshBasicMaterial({ map: ringTex('rgba(70,38,18,0.9)'), transparent: true, opacity: 0.25, depthWrite: false })); m.rotation.x = -Math.PI / 2; m.position.set(p.x, 0.04 + k * 0.001, p.z); sc.add(m); return m; });
  const cup = new T.Mesh(new T.PlaneGeometry(R_CUP * 2, R_CUP * 2), new T.MeshBasicMaterial({ map: ringTex('rgba(70,38,18,0.9)'), transparent: true, opacity: 0, depthWrite: false })); cup.rotation.x = -Math.PI / 2; cup.position.set(0, 0.03, 0); sc.add(cup);
  const house = new T.Group(); const roof = sh(new T.Mesh(new T.ConeGeometry(NOOK.hx * 1.5, 1.8, 4), std('#B03A2E'))); roof.position.set(0, NOOK.h + 0.9, 0); roof.rotation.y = Math.PI / 4; house.add(roof); sc.add(house);
  const door = new T.Mesh(new T.PlaneGeometry(1.4, 2.2), new T.MeshBasicMaterial({ color: '#3A2412' })); door.position.set(0, 1.1, NOOK.hz + 0.02); sc.add(door);
  const xm = new T.Group(); for (const s of [1, -1]) { const b = new T.Mesh(new T.BoxGeometry(4.2, 0.08, 0.6), new T.MeshBasicMaterial({ color: '#E23B2E', transparent: true, opacity: 0 })); b.rotation.y = s * Math.PI / 4; xm.add(b); } xm.position.set(0, 0.1, 7.4); sc.add(xm); xm.visible = false;
  const NP = 900, tr = new T.Line(new T.BufferGeometry(), new T.LineBasicMaterial({ color: '#FFFFFF', transparent: true, opacity: 0.9 })); tr.geometry.setAttribute('position', new T.BufferAttribute(new Float32Array(NP * 3), 3)); sc.add(tr);
  const pts = []; for (let t = LEGS[0].arrive; t <= T_END + 1e-6; t += 1 / 15) { const p = pipPath(t); pts.push([p.x, 0.12, p.z, t]); }
  return { update(t) {
    const n = pts.filter((q) => q[3] <= t).length, arr = tr.geometry.attributes.position.array; for (let i = 0; i < Math.min(n, NP); i++) { arr[i * 3] = pts[i][0]; arr[i * 3 + 1] = pts[i][1]; arr[i * 3 + 2] = pts[i][2]; } tr.geometry.setDrawRange(0, Math.min(n, NP)); tr.geometry.attributes.position.needsUpdate = true;
    rings.forEach((m, k) => { const a = LEGS[k].arrive; m.material.opacity = 0.25 + 0.7 * S(seg(t, a - 0.2, a + 0.5)); });
    cup.material.opacity = 0.95 * S(seg(t, 52, 56)); xm.visible = t > T_END - 3; xm.children.forEach((b) => { b.material.opacity = S(seg(t, T_END - 3, T_END)); });
  } };
}

export { explainer } from './explainer.js';
