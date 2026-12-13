import { makePip, seg, S } from '../../src/world/sim.js';
import { NB, beadX, beadY0, beadTop, BEAD_R, BEAD_H, LAUNCH, tI, TAU, SP, V, HOP_T, MR, marbleY, X0, BASE } from './physics.js';
const Z = 5, BLK_TOP = BASE + BEAD_H;
export const solids = [
  { id: 'blockL', shape: 'box', x: -23, z: Z, hx: 5, hz: 4, y0: 0, h: BLK_TOP, color: '#A9754C' },
  { id: 'blockR', shape: 'box', x: 23.5, z: Z, hx: 5.5, hz: 4, y0: 0, h: BLK_TOP, color: '#A9754C' },
  ...Array.from({ length: NB }, (_, i) => ({ id: 'bead' + i, shape: 'cyl', x: beadX(i), z: Z, r: BEAD_R, y0: 0, h: BEAD_H, color: '#E9C46A', move: (t) => ({ y0: beadY0(i, t) }) })),
];
const hops = []; for (let i = 1; i <= 9; i++) hops.push({ t0: tI(1, i), t1: tI(1, i + 1), kind: 'hop', to: [beadX(i + 1), Z], mode: 'jump', ry: Math.PI / 2 });
export const pip = makePip(solids, [
  { t0: 0, t1: tI(1, 1) - 1.2, kind: 'stand', mode: 'idle', ry: Math.PI / 2 },
  { t0: tI(1, 1) - 1.2, t1: tI(1, 1), kind: 'hop', to: [beadX(1), Z], mode: 'jump', ry: Math.PI / 2 },
  ...hops,
  { t0: tI(1, 10), t1: tI(1, 10) + 1.0, kind: 'hop', to: [19.5, Z], mode: 'jump', ry: Math.PI / 2 },
  { t0: tI(1, 10) + 1.0, t1: 60, kind: 'stand', mode: 'cheer', ry: Math.PI / 2 },
], { x: -20, z: Z, ry: Math.PI / 2 });
export const moods = [[0, 'curious'], [4, 'surprised'], [14, 'happy'], [24, 'determined'], [32, 'excited'], [44, 'happy'], [53, 'surprised']];
const cam = (x, t) => [t, [x, 7, 33], [x, 3.5, Z], 52];
export const camera = [cam(-14, 0), cam(-8, 4), cam(0, 8), cam(8, 12), cam(-14, 20), cam(-14, tI(1, 1) - 2), cam(-12, tI(1, 1)), cam(-5, tI(1, 4)), cam(6, tI(1, 8)), cam(14, tI(1, 10)), cam(14, 46), cam(18, 56), cam(18, 60)];
export const bare = true;
export function build({ T, sc, std, sh }) {
  const wire = new T.Line(new T.BufferGeometry().setFromPoints([new T.Vector3(-18, BASE + 0.3, Z), new T.Vector3(18, BASE + 0.3, Z)]), new T.LineBasicMaterial({ color: '#d9d9d9' })); sc.add(wire);
  const links = Array.from({ length: NB + 1 }, () => { const l = new T.Line(new T.BufferGeometry().setFromPoints([new T.Vector3(), new T.Vector3()]), new T.LineBasicMaterial({ color: '#C0C0C8' })); sc.add(l); return l; });
  const marbles = LAUNCH.map((_, k) => { const m = sh(new T.Mesh(new T.SphereGeometry(MR, 20, 20), std(k ? '#6FA8DC' : '#E24A4A', { roughness: 0.2 }))); sc.add(m); return m; });
  const rc = document.createElement('canvas'); rc.width = rc.height = 256; const g2 = rc.getContext('2d'); g2.strokeStyle = 'rgba(70,38,18,.85)'; g2.lineWidth = 14; g2.beginPath(); g2.arc(128, 128, 110, 0, 6.3); g2.stroke();
  const ring = new T.Mesh(new T.PlaneGeometry(8, 8), new T.MeshBasicMaterial({ map: new T.CanvasTexture(rc), transparent: true, opacity: 0, depthWrite: false })); ring.rotation.x = -Math.PI / 2; ring.position.set(23.5, BLK_TOP + 0.04, Z); sc.add(ring);
  return { update(t) {
    LAUNCH.forEach((_, k) => marbles[k].position.set(X0, marbleY(k, t), Z));
    for (let i = 0; i <= NB; i++) { const pos = links[i].geometry.attributes.position, a = i === 0 ? [-18, BASE + BEAD_H / 2] : [beadX(i - 1), beadY0(i - 1, t) + BEAD_H / 2], b = i === NB ? [18, BASE + BEAD_H / 2] : [beadX(i), beadY0(i, t) + BEAD_H / 2]; pos.setXYZ(0, a[0], a[1], Z); pos.setXYZ(1, b[0], b[1], Z); pos.needsUpdate = true; }
    ring.material.opacity = 0.9 * S(seg(t, 53.5, 56));
  } };
}

export { explainer } from './explainer.js';
