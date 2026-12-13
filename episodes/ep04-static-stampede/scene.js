import { makePip, seg, S } from '../../src/world/sim.js';
import { N, BR, PEN, REACH, tip, q, bunnyPos } from './physics.js';
const wallsH = PEN.wh, cx = (PEN.x0 + PEN.x1) / 2, cz = (PEN.z0 + PEN.z1) / 2, W = PEN.x1 - PEN.x0, D = PEN.z1 - PEN.z0;
export const walls = [
  { id: 'wallBack', shape: 'box', x: PEN.x0 + PEN.wall, z: cz, hx: PEN.wall, hz: D / 2 + PEN.wall, y0: 0, h: wallsH, color: '#8B6B4A' },
  { id: 'wallL', shape: 'box', x: cx, z: PEN.z0 - PEN.wall, hx: W / 2, hz: PEN.wall, y0: 0, h: wallsH, color: '#8B6B4A' },
  { id: 'wallR', shape: 'box', x: cx, z: PEN.z1 + PEN.wall, hx: W / 2, hz: PEN.wall, y0: 0, h: wallsH, color: '#8B6B4A' },
  { id: 'roof', shape: 'box', x: cx, z: cz, hx: W / 2 + 0.4, hz: D / 2 + 0.8, y0: wallsH, h: 0.4, color: '#C9A66B' },
];
const bunnies = Array.from({ length: N }, (_, i) => ({ id: 'bunny' + i, shape: 'cyl', x: 0, z: 0, r: BR, y0: 0, h: BR * 2, invisible: true, move: (t) => { const b = bunnyPos(i, t); return { x: b.x, z: b.z, y0: b.y }; } }));
export const solids = [...walls, ...bunnies];
export const pip = makePip(solids, [{
  t0: 0, t1: 60, kind: 'custom', mode: 'push', fn: (t) => {
    const a = tip(t), b = tip(t + 0.15), c = tip(t - 0.15), sp = Math.hypot(b.x - c.x, b.z - c.z) / 0.3, moving = sp > 0.25;
    const end = t > 41;
    return { x: a.x + REACH, y: end ? Math.max(0, 0) : 0, z: a.z, ry: -Math.PI / 2, mode: end ? (t < 44 ? 'cheer' : 'lookup') : (moving ? 'walk' : 'push'), ph: t * 9, pu: Math.sin(t * 8), rx: 0 };
  },
}], { x: 9, z: 5, ry: -Math.PI / 2 });
export const moods = [[0, 'surprised'], [2.4, 'worried'], [5, 'curious'], [13, 'happy'], [20, 'determined'], [30, 'happy'], [40, 'happy'], [44, 'surprised'], [54, 'curious']];
export const camera = [
  [0, [11, 5, 22], [2, 1.6, 5], 48], [4, [6, 4.5, 19], [0, 1.4, 5], 44], [13, [10, 6, 24], [-2, 1.8, 5], 50], [22, [2, 5, 20], [-6, 1.8, 5], 50], [36, [-4, 5, 22], [-12, 2, 5], 50],
  [41, [-2, 4, 18], [-11, 2, 5], 44], [44, [2, 9, 26], [-6, 1, 5], 54], [52, [0, 12, 24], [-6, 0.5, 5], 52], [60, [2, 10, 22], [-4, 0.5, 5], 50],
];
export const shake = (t) => (t > 44 && t < 51 ? 0.35 : 0);
export function build({ T, sc, std, sh }) {
  const fur = new T.MeshStandardMaterial({ color: '#B9B4AA', roughness: 1 }), eye = new T.MeshBasicMaterial({ color: '#1b1b1b' });
  const bunniesM = Array.from({ length: N }, () => { const g = new T.Group(); const m = sh(new T.Mesh(new T.IcosahedronGeometry(BR, 2), fur)); m.position.y = BR; g.add(m);
    for (const sx of [-0.25, 0.25]) { const e = new T.Mesh(new T.SphereGeometry(0.1, 8, 8), eye); e.position.set(sx, BR + 0.1, BR * 0.9); g.add(e); } sc.add(g); return g; });
  const rod = sh(new T.Mesh(new T.BoxGeometry(0.35, 0.18, 1), std('#4CC3D9', { roughness: 0.3 }))); sc.add(rod);
  const sparks = Array.from({ length: 6 }, () => { const m = new T.Mesh(new T.BoxGeometry(0.15, 0.15, 0.15), new T.MeshBasicMaterial({ color: '#FFF2A0' })); sc.add(m); return m; });
  const vac = new T.Mesh(new T.PlaneGeometry(9, 22), new T.MeshBasicMaterial({ color: '#10080a', transparent: true, opacity: 0, depthWrite: false })); vac.rotation.x = -Math.PI / 2; vac.position.y = 0.05; sc.add(vac);
  const rc = document.createElement('canvas'); rc.width = rc.height = 256; const g = rc.getContext('2d'); g.strokeStyle = 'rgba(70,38,18,.85)'; g.lineWidth = 14; g.beginPath(); g.arc(128, 128, 110, 0, 6.3); g.stroke();
  const rt = new T.CanvasTexture(rc), ring = new T.Mesh(new T.PlaneGeometry(10, 10), new T.MeshBasicMaterial({ map: rt, transparent: true, opacity: 0, depthWrite: false })); ring.rotation.x = -Math.PI / 2; ring.position.set(-2, 0.04, 5); sc.add(ring);
  return { update(t, st) {
    const a = tip(t); bunniesM.forEach((g, i) => { const b = bunnyPos(i, t); g.position.set(b.x, b.y, b.z); g.rotation.y = Math.atan2(a.x - b.x, a.z - b.z); });
    // ruler from Pip's hand (held high) to the tip
    const hx = st.x - 0.9, hy = 1.3, ty = 3.4, dx = a.x - hx, dy = ty - hy, dz = a.z - st.z, L = Math.hypot(dx, dy, dz);
    rod.scale.set(1, 1, L); rod.position.set((hx + a.x) / 2, (hy + ty) / 2, (st.z + a.z) / 2); rod.lookAt(a.x, ty, a.z);
    const charging = t < 2.2 || (t >= 20 && t < 21.5);
    sparks.forEach((s, i) => { s.visible = charging; s.position.set(a.x + Math.sin(t * 40 + i * 2) * 0.6, ty + Math.cos(t * 33 + i) * 0.5, a.z + Math.sin(t * 27 + i * 5) * 0.6); });
    vac.position.set(8 - 30 * seg(t, 44, 50.5), 0.05, 5); vac.material.opacity = 0.5 * (t > 44 && t < 51 ? 1 : 0);
    ring.material.opacity = 0.9 * S(seg(t, 53, 54.5));
  } };
}

export { explainer } from './explainer.js';
