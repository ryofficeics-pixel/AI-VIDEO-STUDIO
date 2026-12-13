// EP02 scene declaration: pure data + math (no THREE import) so tests can run it; visuals built in build(ctx).
import { makePip, seg, S, bounceY, G } from '../../src/world/sim.js';
import { R, TH, tilt, precAz, spinAngle, centerY, T_FALL, T_TREMOR, topplePhi, toppleDone } from './physics.js';
const A = { x: 0, z: 0 }, B = { x: -15, z: -7 };           // spinning coin, still coin
const heightOf = (phi) => 2 * R * Math.sin(phi) + TH * Math.cos(phi); // vertical extent of a tilted disc
const phiA = (t) => (t >= T_FALL ? 0 : tilt(t));
// extra lean when pushed at t=6.2..7.4 (precession turns the push sideways, the coin does not fall toward Pip)
export const leanA = (t) => 0.22 * Math.sin(Math.PI * seg(t, 6.3, 7.5)) ;
export const solids = [
  { id: 'coinA', shape: 'cyl', x: A.x, z: A.z, r: R + 0.05, y0: 0, h: 0, move: (t) => ({ h: t >= T_FALL ? TH : heightOf(phiA(t)) }), invisible: true },
  { id: 'coinB', shape: 'cyl', x: B.x, z: B.z, r: R + 0.05, y0: 0, h: 0, move: (t) => ({ h: toppleDone() < t ? TH : heightOf(topplePhi(t)) }), invisible: true },
];
export const pip = makePip(solids, [
  { t0: 0.6, t1: 3.2, kind: 'walk', to: [3.2, 11.5], mode: 'walk', linear: true },
  { t0: 3.2, t1: 4.2, kind: 'stand', mode: 'lookup' },
  { t0: 4.4, t1: 5.9, kind: 'walk', to: [1.0, 6.1], mode: 'walk' },
  { t0: 5.9, t1: 7.4, kind: 'stand', mode: 'push', extra: (t) => ({ pu: Math.sin(t * 7) }) },
  { t0: 7.4, t1: 8.3, kind: 'walk', to: [3.0, 8.6], mode: 'walkback', ry: 0 },
  { t0: 8.3, t1: 24.5, kind: 'stand', mode: 'look', ry: 0.4 },
  { t0: 24.5, t1: 26.0, kind: 'walk', to: [-6.5, 2.0], mode: 'walk', ry: -1.0 },
  { t0: 26.0, t1: 33.5, kind: 'stand', mode: 'startled', ry: -1.9 },
  { t0: 33.5, t1: 36.0, kind: 'walk', to: [3.5, 9.0], mode: 'walk', ry: 0 },
  { t0: 36.0, t1: 44.2, kind: 'stand', mode: 'look', ry: 0 },
  { t0: 44.2, t1: 45.7, kind: 'walk', to: [6.5, 10.5], mode: 'walkback', ry: 0 },
  { t0: 45.7, t1: 47.9, kind: 'stand', mode: 'duck' },
  { t0: 47.9, t1: 48.8, kind: 'stand', mode: 'cheer' },
  { t0: 48.8, t1: 50.4, kind: 'walk', to: [0.5, 6.2], mode: 'walk', ry: Math.PI },
  { t0: 50.4, t1: 51.1, kind: 'hop', to: [0.4, 2.6], mode: 'jump', ry: Math.PI },
  { t0: 51.1, t1: 54.0, kind: 'stand', mode: 'dance', rate: 9 },
  { t0: 54.0, t1: 60, kind: 'stand', mode: 'lookdown', ry: Math.PI },
], { x: 3.2, z: 19, ry: 0 });
export const moods = [[0, 'surprised'], [3, 'curious'], [5.9, 'determined'], [7.4, 'surprised'], [11, 'curious'], [22.5, 'happy'], [26, 'worried'], [28.5, 'surprised'], [32, 'curious'], [40, 'worried'], [45, 'surprised'], [48, 'happy'], [52, 'happy'], [54.2, 'surprised']];
export const camera = [
  [0, [10, 4.5, 24], [0, 3.8, 0], 50], [3, [9, 3.8, 22], [1.5, 2.6, 6], 50], [5.5, [5.5, 3.2, 14], [0.5, 2.4, 3.5], 46], [8.5, [9, 4.5, 20], [0, 3.6, 2], 50],
  [24, [8, 4.5, 18], [-3, 2.8, 0], 52], [26, [-1, 5, 14], [-8, 2.4, -2], 52], [30, [4, 6, 18], [-5, 2.4, -1], 54], [35, [10, 4.2, 20], [0, 3, 2], 50],
  [44, [9, 3.4, 21], [1, 2.0, 2], 44], [47.4, [9, 2.6, 21], [1, 1.2, 2], 40], [49.5, [7, 6, 17], [1, 1.5, 3.5], 50], [55, [5, 11, 15], [0, 0.5, 2], 52], [60, [4, 13, 13], [0, 0, 1.5], 48],
];
export const shake = (t) => (t >= T_TREMOR ? 1.1 * Math.exp(-(t - T_TREMOR) * 5) : 0) + (t > 47.0 ? 0.5 * Math.exp(-(t - 47.0) * 8) : 0) + (t > 6.9 ? 0.2 * Math.exp(-(t - 6.9) * 8) : 0);

export function build({ T, sc, std, sh }) {
  const face = document.createElement('canvas'); face.width = face.height = 256; const g = face.getContext('2d');
  g.fillStyle = '#E8B84A'; g.fillRect(0, 0, 256, 256); g.strokeStyle = '#9C7416'; g.lineWidth = 12; g.beginPath(); g.arc(128, 128, 112, 0, 6.3); g.stroke();
  g.fillStyle = '#9C7416'; g.beginPath(); for (let i = 0; i < 10; i++) { const a = -1.57 + i * 0.628, r = i % 2 ? 36 : 84; g.lineTo(128 + Math.cos(a) * r, 128 + Math.sin(a) * r); } g.fill();
  const tex = new T.CanvasTexture(face); tex.colorSpace = T.SRGBColorSpace;
  const mats = [std('#D9A93C', { metalness: 0.5, roughness: 0.35 }), std('#fff', { map: tex, metalness: 0.4, roughness: 0.35 }), std('#fff', { map: tex, metalness: 0.4, roughness: 0.35 })];
  const mkCoin = () => { const root = new T.Group(), mid = new T.Group(), inner = new T.Group(); root.add(mid); mid.add(inner); inner.add(sh(new T.Mesh(new T.CylinderGeometry(R, R, TH, 64), mats))); sc.add(root); return { root, mid, inner }; };
  const a = mkCoin(), b = mkCoin();
  // finger shadow retreating at the start (agent for the spin) + ring decal at the end
  const finger = new T.Mesh(new T.CircleGeometry(3.2, 32), new T.MeshBasicMaterial({ color: '#10080a', transparent: true, opacity: 0, depthWrite: false })); finger.rotation.x = -Math.PI / 2; finger.scale.set(1.8, 0.7, 1); finger.position.y = 0.05; sc.add(finger);
  const ringC = document.createElement('canvas'); ringC.width = ringC.height = 256; const rg = ringC.getContext('2d'); rg.strokeStyle = 'rgba(70,38,18,.85)'; rg.lineWidth = 14; rg.beginPath(); rg.arc(128, 128, 110, 0, 6.3); rg.stroke(); rg.strokeStyle = 'rgba(70,38,18,.3)'; rg.lineWidth = 28; rg.beginPath(); rg.arc(128, 128, 98, 0, 6.3); rg.stroke();
  const ringT = new T.CanvasTexture(ringC); ringT.colorSpace = T.SRGBColorSpace;
  const ring = new T.Mesh(new T.PlaneGeometry(R * 2.5, R * 2.5), new T.MeshBasicMaterial({ map: ringT, transparent: true, opacity: 0, depthWrite: false })); ring.rotation.x = -Math.PI / 2; ring.position.set(A.x, 0.04, A.z); sc.add(ring);
  return { update(t) {
    // coin A: azimuth precesses, tilt per Euler-disc model, +push lean; spin mark rotates
    const fa = t < T_FALL, ph = phiA(t), az = fa ? precAz(t) : precAz(T_FALL);
    a.root.rotation.y = az; a.mid.rotation.x = ph; a.mid.rotation.z = fa ? leanA(t) : 0; a.inner.rotation.y = fa ? spinAngle(t) : spinAngle(T_FALL);
    const bounce = t > T_FALL ? bounceY(t - T_FALL, G * 0.5, 0.2) : 0;
    a.root.position.set(A.x, centerY(ph) + bounce, A.z);
    // coin B: still, topples at the tremor about its bottom edge
    const pb = topplePhi(t); b.root.rotation.y = 0.5; b.mid.rotation.x = pb; b.root.position.set(B.x, centerY(pb), B.z);
    finger.position.set(lerpN(A.x + 3, A.x + 26, seg(t, 0, 1.2)), 0.05, A.z + 6 - 3 * seg(t, 0, 1.2)); finger.material.opacity = 0.5 * (1 - seg(t, 0.9, 1.3)) * (t < 1.3 ? 1 : 0);
    ring.material.opacity = 0.9 * S(seg(t, 52.4, 53.6));
  } };
}
const lerpN = (a, b, u) => a + (b - a) * u;

export { explainer } from './explainer.js';
