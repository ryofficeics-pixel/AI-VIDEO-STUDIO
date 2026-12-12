// Pixel Pip — procedural hierarchical 3D rig (browser ES module, takes THREE as arg).
// Identity lock lives in PIP (palette + proportions). Do not edit values without a canon version bump.
export const PIP = Object.freeze({
  version: '0.1-proposal',
  height: 1.62, // body height in units, antenna excluded
  palette: {
    body: '#2EC4B6', belly: '#BFF3EA', eye: '#FFFFFF', pupil: '#1B1F3B', outline: '#14213D',
    scarf: '#FF4F81', scarfPixel: '#FFD23F', antennaTip: '#FFD23F', cheek: '#FF8FA3',
    boots: '#3A3F6B', mouthIn: '#7A1F3D', tongue: '#FF7A93',
  },
});

export function createPip(THREE) {
  const P = PIP.palette;
  const std = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.6, metalness: 0, ...o });
  const outlineMat = new THREE.MeshBasicMaterial({ color: P.outline, side: THREE.BackSide });
  // part(): mesh + inverted-hull outline in one group, so scale/position apply to both
  function part(geo, mat, { outline = 1.07, scale = [1, 1, 1], pos = [0, 0, 0], cast = true } = {}) {
    const g = new THREE.Group();
    const m = new THREE.Mesh(geo, mat); m.castShadow = cast; m.receiveShadow = true; g.add(m);
    if (outline) { const o = new THREE.Mesh(geo, outlineMat); o.scale.setScalar(outline); g.add(o); }
    g.scale.set(...scale); g.position.set(...pos); return g;
  }
  const sph = (r) => new THREE.SphereGeometry(r, 32, 24);
  const cap = (r, l) => new THREE.CapsuleGeometry(r, l, 8, 16);

  const root = new THREE.Group(); root.name = 'pip';
  const hips = new THREE.Group(); hips.position.y = 0.34; root.add(hips);
  const torso = new THREE.Group(); hips.add(torso);
  torso.add(part(cap(0.21, 0.16), std(P.body), { pos: [0, 0.2, 0] }));
  torso.add(part(sph(0.17), std(P.belly), { outline: 0, scale: [1, 1.15, 0.5], pos: [0, 0.2, 0.15] }));

  // head (pivot at neck)
  const neck = new THREE.Group(); neck.position.y = 0.58; torso.add(neck);
  const head = new THREE.Group(); neck.add(head);
  head.add(part(sph(0.5), std(P.body), { scale: [1, 0.88, 0.95], pos: [0, 0.34, 0] }));
  const faceC = new THREE.Group(); faceC.position.set(0, 0.36, 0); head.add(faceC);
  const eyes = {};
  for (const [k, s] of [['L', -1], ['R', 1]]) {
    const eye = new THREE.Group(); eye.position.set(s * 0.17, 0.03, 0.38); faceC.add(eye);
    eye.add(part(sph(0.13), std(P.eye, { roughness: 0.2 }), { scale: [1, 1.2, 0.55], outline: 1.08 }));
    const pupil = new THREE.Group(); pupil.position.z = 0.055; eye.add(pupil);
    pupil.add(part(sph(0.075), std(P.pupil, { roughness: 0.15 }), { outline: 0, scale: [1, 1.15, 0.5] }));
    const hl = new THREE.Mesh(sph(0.024), new THREE.MeshBasicMaterial({ color: '#fff' })); hl.position.set(0.03, 0.04, 0.045); pupil.add(hl);
    const brow = part(cap(0.018, 0.1), std(P.outline), { outline: 0, cast: false }); brow.rotation.z = Math.PI / 2; 
    const browG = new THREE.Group(); browG.position.set(s * 0.17, 0.2, 0.4); browG.add(brow); faceC.add(browG);
    const cheek = new THREE.Mesh(new THREE.CircleGeometry(0.06, 20), new THREE.MeshBasicMaterial({ color: P.cheek, transparent: true, opacity: 0.8 }));
    cheek.position.set(s * 0.29, -0.07, 0.355); cheek.rotation.y = s * 0.55; faceC.add(cheek);
    eyes[k] = { eye, pupil, browG, cheek, s };
  }
  const mouth = new THREE.Group(); mouth.position.set(0, -0.1, 0.43); faceC.add(mouth);
  const smile = new THREE.Mesh(new THREE.TorusGeometry(0.1, 0.018, 8, 20, Math.PI), new THREE.MeshBasicMaterial({ color: P.outline }));
  smile.rotation.z = Math.PI; mouth.add(smile);
  const open = new THREE.Group(); mouth.add(open);
  open.add(new THREE.Mesh(sph(0.085), new THREE.MeshBasicMaterial({ color: P.mouthIn })));
  const tongue = new THREE.Mesh(sph(0.04), new THREE.MeshBasicMaterial({ color: P.tongue })); tongue.position.set(0, -0.035, 0.02); tongue.scale.set(1, 0.5, 0.6); open.add(tongue);

  // antenna with glowing pixel
  const antenna = new THREE.Group(); antenna.position.set(0, 0.76, 0); head.add(antenna);
  antenna.add(part(new THREE.CylinderGeometry(0.014, 0.02, 0.26, 8), std(P.outline), { outline: 0, pos: [0, 0.13, 0] }));
  const tipMat = new THREE.MeshStandardMaterial({ color: P.antennaTip, emissive: P.antennaTip, emissiveIntensity: 0.6, roughness: 0.4 });
  const tip = part(new THREE.BoxGeometry(0.11, 0.11, 0.11), tipMat, { outline: 1.12, pos: [0, 0.3, 0] }); tip.rotation.set(0.4, 0.6, 0); antenna.add(tip);
  const tipLight = new THREE.PointLight(P.antennaTip, 0.4, 3); tipLight.position.set(0, 0.3, 0.05); antenna.add(tipLight);

  // scarf: ring + pixel-pattern tail
  const sc = document.createElement('canvas'); sc.width = sc.height = 3;
  const cx = sc.getContext('2d'); for (let y = 0; y < 3; y++) for (let x = 0; x < 3; x++) { cx.fillStyle = (x + y) % 2 ? P.scarfPixel : P.scarf; cx.fillRect(x, y, 1, 1); }
  const scTex = new THREE.CanvasTexture(sc); scTex.magFilter = THREE.NearestFilter; scTex.colorSpace = THREE.SRGBColorSpace;
  const scarf = new THREE.Group(); scarf.position.y = 0.4; torso.add(scarf);
  const ring = part(new THREE.TorusGeometry(0.23, 0.07, 12, 28), std(P.scarf), { outline: 1.1, pos: [0, 0.02, 0] }); ring.rotation.x = Math.PI / 2; scarf.add(ring);
  const tail = new THREE.Group(); tail.position.set(0.14, -0.04, 0.2); scarf.add(tail);
  tail.add(part(new THREE.BoxGeometry(0.11, 0.3, 0.03), std('#ffffff', { map: scTex }), { outline: 1.12, pos: [0, -0.15, 0] }));

  // limbs
  const limb = (x, y, len, r, col, hand) => {
    const g = new THREE.Group(); g.position.set(x, y, 0);
    g.add(part(cap(r, len), std(col), { pos: [0, -(len / 2 + r * 0.6), 0] }));
    return g;
  };
  const armL = limb(-0.25, 0.42, 0.14, 0.055, P.body), armR = limb(0.25, 0.42, 0.14, 0.055, P.body);
  for (const a of [armL, armR]) { a.add(part(sph(0.075), std(P.belly), { pos: [0, -0.26, 0] })); torso.add(a); }
  armL.rotation.z = 0.25; armR.rotation.z = -0.25;
  const legL = limb(-0.1, 0, 0.1, 0.065, P.body), legR = limb(0.1, 0, 0.1, 0.065, P.body);
  for (const l of [legL, legR]) {
    l.add(part(sph(0.12), std(P.boots), { scale: [1, 0.6, 1.5], pos: [0, -0.27, 0.05] })); hips.add(l);
  }

  const face = { open: 0, smile: 0.8, brow: 0, browY: 0, eyeOpen: 1, lookX: 0, lookY: 0, blush: 1, glow: 0.6, tipColor: P.antennaTip };
  function applyFace() {
    smile.visible = face.open < 0.12;
    open.visible = !smile.visible;
    smile.scale.set(1, face.smile, 1);
    open.scale.set(1.2 + face.smile * 0.35, 0.25 + face.open * 1.4, 0.6);
    for (const k of ['L', 'R']) {
      const e = eyes[k];
      e.eye.scale.y = Math.max(0.05, face.eyeOpen);
      e.pupil.position.x = face.lookX * 0.05; e.pupil.position.y = face.lookY * 0.06;
      e.browG.position.y = 0.2 + face.browY * 0.06;
      e.browG.rotation.z = -e.s * face.brow * 0.5; // +brow = worried (inner up); -brow = angry/determined
      e.cheek.material.opacity = 0.8 * face.blush;
    }
    tipMat.emissiveIntensity = face.glow * 1.6; tipLight.intensity = face.glow * 0.8;
    tipMat.color.set(face.tipColor); tipMat.emissive.set(face.tipColor); tipLight.color.set(face.tipColor);
  }
  applyFace();
  const FACES = {
    neutral: { open: 0, smile: 0.5, brow: 0, browY: 0, eyeOpen: 1 },
    happy: { open: 0.55, smile: 1, brow: 0, browY: 0.5, eyeOpen: 0.9, glow: 0.9 },
    surprised: { open: 1, smile: 0.2, brow: 0, browY: 1.6, eyeOpen: 1.2, glow: 1.4, tipColor: '#FFFFFF' },
    worried: { open: 0, smile: -0.6, brow: 1.2, browY: 0.7, eyeOpen: 1, glow: 0.25, tipColor: '#FF8A5C' },
    determined: { open: 0, smile: 0.35, brow: -1.1, browY: -0.4, eyeOpen: 0.8, glow: 1, tipColor: '#7CFFCB' },
    sad: { open: 0, smile: -0.9, brow: 1.4, browY: 0.2, eyeOpen: 0.75, glow: 0.15, tipColor: '#7FA8FF' },
    mischief: { open: 0.2, smile: 1, brow: -0.7, browY: 0.3, eyeOpen: 0.7, glow: 1, tipColor: '#FF4F81' },
  };
  return {
    root, hips, torso, head, neck, armL, armR, legL, legR, antenna, scarf, tail, face, FACES,
    setFace(name, extra = {}) { Object.assign(face, { glow: 0.6, tipColor: P.antennaTip, lookX: 0, lookY: 0, blush: 1 }, FACES[name], extra); applyFace(); },
    updateFace(extra) { Object.assign(face, extra); applyFace(); },
  };
}
