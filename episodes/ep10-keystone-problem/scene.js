import { makePip, seg, S, supportY } from '../../src/world/sim.js';
import { Y0, H, HALF, THK, KEY_HW, Z, PIER_X, A, yc, top, bottom, slope, SCAF_HW, SCAF_TOP, PIER_TOP, HOIST, keyPos, scafZ, SCAF_PULL } from './physics.js';
export const solids = [
  { id: 'pierL', shape: 'box', x: -PIER_X - 0.0, z: Z, hx: 2.4, hz: 2.4, y0: 0, h: PIER_TOP, color: '#9A9288' },
  { id: 'pierR', shape: 'box', x: PIER_X + 0.0, z: Z, hx: 2.4, hz: 2.4, y0: 0, h: PIER_TOP, color: '#9A9288' },
  { id: 'archL', shape: 'box', x: -(HALF + KEY_HW) / 2 - 0.0, z: Z, hx: (HALF - KEY_HW) / 2 + 1.0, hz: 2, y0: 3, h: 1, invisible: true, top: (x) => (x > -HALF - 1 && x < -KEY_HW ? top(Math.max(-HALF, x)) : -1) },
  { id: 'archR', shape: 'box', x: (HALF + KEY_HW) / 2, z: Z, hx: (HALF - KEY_HW) / 2 + 1.0, hz: 2, y0: 3, h: 1, invisible: true, top: (x) => (x < HALF + 1 && x > KEY_HW ? top(Math.min(HALF, x)) : -1) },
  { id: 'key', shape: 'box', x: 0, z: Z, hx: KEY_HW, hz: 2, y0: 0, h: THK, invisible: true, move: (t) => { const k = keyPos(t); return { x: k.x, z: k.z, y0: k.y - THK / 2 }; } },
  { id: 'mast', shape: 'box', x: 0, z: Z - 6, hx: 0.7, hz: 0.7, y0: 0, h: 22, color: '#8B6B4A' },
  { id: 'gantry', shape: 'box', x: 0, z: Z + 2.5, hx: 0.5, hz: 8.5, y0: 22, h: 0.8, color: '#8B6B4A' },
  { id: 'scaffold', shape: 'box', x: 0, z: Z, hx: SCAF_HW, hz: 2, y0: 0, h: SCAF_TOP, color: '#C9A66B', move: (t) => ({ z: scafZ(t) }) },
];
const ROPE = 5.0, TOWARD = Math.PI;                                           // rope length between scaffold and Pip
const pull = (t) => ({ x: 5.5, y: 0, z: scafZ(t) + ROPE, ry: TOWARD, mode: 'push', ph: t * 9, pu: Math.sin(t * 8), rx: 0 });
const haul = (t) => ({ x: 4 + 5 * ((t - 6) / 10), y: 0, z: Z + 11, ry: -Math.PI / 2, mode: 'push', ph: t * 9, pu: Math.sin(t * 8), rx: 0 });
export const pip = makePip(solids, [
  { t0: 0, t1: 6, kind: 'walk', to: [4, Z + 11], mode: 'walk', ry: -Math.PI / 2 },
  { t0: 6, t1: 16, kind: 'custom', mode: 'push', to: [9, Z + 11], yEnd: 0, ry: -Math.PI / 2, fn: haul },
  { t0: 16, t1: SCAF_PULL[0], kind: 'walk', to: [5.5, scafZ(SCAF_PULL[0]) + ROPE], mode: 'walk', ry: Math.PI },
  { t0: SCAF_PULL[0], t1: SCAF_PULL[1], kind: 'custom', mode: 'push', to: [5.5, scafZ(SCAF_PULL[1]) + ROPE], yEnd: 0, ry: Math.PI, fn: pull },
  { t0: SCAF_PULL[1], t1: 26, kind: 'walk', to: [-9, 41], mode: 'walk', ry: -Math.PI / 2 },
  { t0: 26, t1: 29.5, kind: 'walk', to: [-14.5, Z + 4.5], mode: 'walk', ry: -Math.PI / 2 },
  { t0: 29.6, t1: 30.6, kind: 'hop', to: [-14.5, Z], mode: 'jump', ry: Math.PI / 2 },
  { t0: 31, t1: 43, kind: 'custom', to: [13.5, Z], yEnd: PIER_TOP, ry: Math.PI / 2, mode: 'walk', fn: (t) => { const x = -14.5 + 28 * ((t - 31) / 12); return { x, y: supportY(solids, x, Z, t, 11), z: Z, ry: Math.PI / 2, mode: 'walk', ph: t * 10, pu: 0, rx: 0 }; } },
  { t0: 43, t1: 60, kind: 'stand', mode: 'cheer', ry: -Math.PI / 2 },
], { x: -4, z: 18, ry: -Math.PI / 2 });
export const moods = [[0, 'curious'], [6, 'determined'], [9, 'surprised'], [18, 'worried'], [22, 'surprised'], [31, 'happy'], [43, 'happy'], [52, 'curious']];
export const camera = [[0, [0, 11, 52], [0, 6.5, Z], 58], [30, [0, 11, 52], [0, 7, Z], 58], [60, [0, 12, 54], [0, 6.5, Z], 58]];
export const bare = true;
export function build({ T, sc, std, sh }) {
  const stone = std('#CDB98E', { roughness: 0.9 }), N = 9;
  const blocks = []; const mk = (x0, x1) => { const m = sh(new T.Mesh(new T.BufferGeometry(), stone)); const pts = [[x0, bottom(x0)], [x1, bottom(x1)], [x1, top(x1)], [x0, top(x0)]]; const v = []; const z0 = Z - 2, z1 = Z + 2;
    const P = (p, z) => [p[0], p[1], z]; const q = pts; const faces = [[q[0], q[1], q[2], q[3]]]; // front/back/top/bottom as quads
    const quad = (a, b, c, d) => { v.push(...a, ...b, ...c, ...a, ...c, ...d); }; const f = q.map((p) => P(p, z1)), b = q.map((p) => P(p, z0));
    quad(f[0], f[1], f[2], f[3]); quad(b[1], b[0], b[3], b[2]); quad(f[3], f[2], b[2], b[3]); quad(b[0], b[1], f[1], f[0]); quad(b[0], f[0], f[3], b[3]); quad(f[1], b[1], b[2], f[2]);
    m.geometry.setAttribute('position', new T.Float32BufferAttribute(v, 3)); m.geometry.computeVertexNormals(); sc.add(m); return m; };
  const edgesL = Array.from({ length: N + 1 }, (_, i) => -HALF + (i * (HALF - KEY_HW)) / N), edgesR = edgesL.map((x) => -x).reverse();
  for (let i = 0; i < N; i++) { mk(edgesL[i] + 0.02, edgesL[i + 1] - 0.02); mk(edgesR[i] + 0.02, edgesR[i + 1] - 0.02); }
  const key = sh(new T.Mesh(new T.BoxGeometry(KEY_HW * 2 - 0.04, THK, 4), std('#E8A33D', { roughness: 0.6 }))); sc.add(key);
  const mkLine = () => { const l = new T.Line(new T.BufferGeometry().setFromPoints([new T.Vector3(), new T.Vector3()]), new T.LineBasicMaterial({ color: '#F5E9C8' })); sc.add(l); return l; }; const rope2 = mkLine(), rope3 = mkLine(), rope4 = mkLine();
  const rope = new T.Line(new T.BufferGeometry().setFromPoints([new T.Vector3(), new T.Vector3()]), new T.LineBasicMaterial({ color: '#F5E9C8' })); sc.add(rope);
  const rc = document.createElement('canvas'); rc.width = rc.height = 256; const g2 = rc.getContext('2d'); g2.strokeStyle = 'rgba(70,38,18,.85)'; g2.lineWidth = 14; g2.beginPath(); g2.arc(128, 128, 110, 0, 6.3); g2.stroke();
  const ring = new T.Mesh(new T.PlaneGeometry(10, 10), new T.MeshBasicMaterial({ map: new T.CanvasTexture(rc), transparent: true, opacity: 0, depthWrite: false })); ring.rotation.x = -Math.PI / 2; ring.position.set(0, 0.05, Z); sc.add(ring);
  return { update(t, st) { const k = keyPos(t); key.position.set(k.x, k.y, k.z);
    const pos = rope.geometry.attributes.position; pos.setXYZ(0, 0, 1, scafZ(t) + 2); pos.setXYZ(1, st.x, 1.3, st.z); pos.needsUpdate = true; rope.visible = t > 15.5 && t < SCAF_PULL[1] + 0.5;
    const hr = rope2.geometry.attributes.position; hr.setXYZ(0, 0, k.y + THK / 2, k.z); hr.setXYZ(1, 0, 22, k.z); hr.needsUpdate = true; const h3 = rope3.geometry.attributes.position; h3.setXYZ(0, 0, 22, k.z); h3.setXYZ(1, 0, 22, Z - 6); h3.needsUpdate = true; const h4 = rope4.geometry.attributes.position; h4.setXYZ(0, 0, 22, Z - 6); h4.setXYZ(1, st.x + 0.9, 1.3, st.z); h4.needsUpdate = true; rope2.visible = rope3.visible = rope4.visible = t < 16.5; 
    ring.material.opacity = 0.9 * S(seg(t, 49, 52)); } };
}

export { explainer } from './explainer.js';
