// The Benchlands — reusable environment builder (browser ES module). 1 cm ≈ 1.9 units. Pip ≈ 1.6 units tall.
export function buildBenchlands(THREE, opts = {}) { // opts.bare: floor + far landmarks only (episodes place their own props)
  const g = new THREE.Group(); g.name = 'benchlands';
  const std = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.7, ...o });
  const rnd = (() => { let s = 7; return () => (s = (s * 16807) % 2147483647) / 2147483647; })();
  const sh = (m) => { m.castShadow = true; m.receiveShadow = true; return m; };

  // wood plank floor (procedural texture)
  const cv = document.createElement('canvas'); cv.width = 2048; cv.height = 1024; const c = cv.getContext('2d');
  const plankH = 256;
  for (let p = 0; p < 4; p++) {
    const base = [196, 140, 88].map((v) => v + (rnd() - 0.5) * 26);
    c.fillStyle = `rgb(${base})`; c.fillRect(0, p * plankH, 2048, plankH);
    for (let i = 0; i < 70; i++) { // grain
      const y = p * plankH + rnd() * plankH; c.strokeStyle = `rgba(90,52,24,${0.1 + rnd() * 0.18})`; c.lineWidth = 1 + rnd() * 2.5; c.beginPath();
      const a = rnd() * 6; c.moveTo(0, y); for (let x = 0; x <= 2048; x += 64) c.lineTo(x, y + Math.sin(x * 0.004 + a) * (6 + rnd() * 4)); c.stroke();
    }
    c.fillStyle = 'rgba(50,28,12,.9)'; c.fillRect(0, p * plankH, 2048, 5); // seam
    const kx = rnd() * 2000, ky = p * plankH + 60 + rnd() * 140; c.strokeStyle = 'rgba(80,44,20,.5)'; c.lineWidth = 3;
    for (let r = 6; r < 34; r += 7) { c.beginPath(); c.ellipse(kx, ky, r * 1.8, r, 0, 0, 6.3); c.stroke(); }
  }
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.repeat.set(3, 3); tex.anisotropy = 8;
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(260, 150), std('#ffffff', { map: tex, roughness: 0.85 }));
  floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; floor.position.set(40, 0, -20); g.add(floor);

  const propStart = g.children.length;
  // pencil (hex) lying across the path, along z
  const pencil = new THREE.Group(); const R = 1.25, L = 44;
  const body = sh(new THREE.Mesh(new THREE.CylinderGeometry(R, R, L, 6), std('#F2C14E', { roughness: 0.45 })));
  const tipWood = sh(new THREE.Mesh(new THREE.ConeGeometry(R, 3.2, 6), std('#E8C99B'))); tipWood.position.y = L / 2 + 1.6;
  const lead = sh(new THREE.Mesh(new THREE.ConeGeometry(0.42, 1.1, 12), std('#3B3B45'))); lead.position.y = L / 2 + 3.7;
  const fer = sh(new THREE.Mesh(new THREE.CylinderGeometry(R * 1.02, R * 1.02, 2.4, 6), std('#C5CCD3', { metalness: 0.3, roughness: 0.35 }))); fer.position.y = -L / 2 - 1.2;
  const eraser = sh(new THREE.Mesh(new THREE.CylinderGeometry(R * 0.9, R * 0.9, 2, 16), std('#F08A9B'))); eraser.position.y = -L / 2 - 3.4;
  pencil.add(body, tipWood, lead, fer, eraser); pencil.rotation.x = Math.PI / 2; pencil.position.set(17, R * 0.87, -2); g.add(pencil);
  // spare pencil in the background
  const p2 = pencil.clone(); p2.position.set(-4, R * 0.87, -26); p2.rotation.z = 1.15; g.add(p2);

  // ruler path
  const rc = document.createElement('canvas'); rc.width = 2048; rc.height = 128; const rx = rc.getContext('2d');
  rx.fillStyle = '#F1E3BD'; rx.fillRect(0, 0, 2048, 128); rx.fillStyle = '#3a2a18'; rx.font = 'bold 28px sans-serif';
  for (let i = 0; i <= 64; i++) { const x = i * 32; rx.fillRect(x, 0, 3, i % 5 === 0 ? 60 : 32); if (i % 5 === 0) rx.fillText(String(i / 5), x + 6, 92); }
  const rt = new THREE.CanvasTexture(rc); rt.colorSpace = THREE.SRGBColorSpace;
  const ruler = sh(new THREE.Mesh(new THREE.BoxGeometry(80, 0.35, 6), [0, 0, std('#fff', { map: rt }), 0, 0, 0].map((m, i) => (m ? m : std('#D9C28F')))));
  ruler.position.set(14, 0.18, 3.5); g.add(ruler);

  // screws (steel posts with slotted heads)
  const screwMat = std('#AEB8C3', { metalness: 0.25, roughness: 0.4 });
  const screw = (x, z, h = 5, r = 1.3, tilt = 0) => {
    const s = new THREE.Group();
    s.add(sh(new THREE.Mesh(new THREE.CylinderGeometry(r * 0.55, r * 0.55, h, 12), screwMat)));
    const head = sh(new THREE.Mesh(new THREE.CylinderGeometry(r, r * 0.8, 0.9, 20), screwMat)); head.position.y = h / 2; s.add(head);
    const slot = new THREE.Mesh(new THREE.BoxGeometry(r * 1.8, 0.2, 0.3), std('#2b2f36')); slot.position.y = h / 2 + 0.42; slot.rotation.y = rnd() * 3; s.add(slot);
    s.position.set(x, h / 2 - 0.2, z); s.rotation.z = tilt; g.add(s);
  };
  [[22, -9, 6], [27.5, 1, 4.2], [33, -9, 7.5], [22, -6, 5], [34, -3, 6], [26, -12, 8], [38, 5, 5]].forEach(([x, z, h]) => screw(x, z, h, 1.2 + rnd() * 0.5, (rnd() - 0.5) * 0.15));

  if (opts.bare) g.children.splice(propStart);
  // Mug Canyon (landmark)
  const mug = new THREE.Group(); const mr = 12, mh = 18;
  mug.add(sh(new THREE.Mesh(new THREE.CylinderGeometry(mr, mr * 0.95, mh, 48, 1, true), std('#C8553D', { roughness: 0.25, side: THREE.DoubleSide }))));
  const base = sh(new THREE.Mesh(new THREE.CylinderGeometry(mr * 0.95, mr * 0.95, 0.6, 48), std('#C8553D', { roughness: 0.25 }))); base.position.y = -mh / 2 + 0.3; mug.add(base);
  const coffee = new THREE.Mesh(new THREE.CircleGeometry(mr * 0.97, 48), std('#4B2E1E', { roughness: 0.15 })); coffee.rotation.x = -Math.PI / 2; coffee.position.y = mh / 2 - 3; mug.add(coffee);
  const rim = sh(new THREE.Mesh(new THREE.TorusGeometry(mr, 0.5, 12, 64), std('#E7745A', { roughness: 0.2 }))); rim.rotation.x = Math.PI / 2; rim.position.y = mh / 2; mug.add(rim);
  const handle = sh(new THREE.Mesh(new THREE.TorusGeometry(6, 1.5, 12, 32, Math.PI * 1.1), std('#C8553D', { roughness: 0.25 }))); handle.position.set(mr, 0, 0); handle.rotation.z = -Math.PI * 0.55; mug.add(handle);
  mug.position.set(50, mh / 2, -16); g.add(mug);

  // Vise Cliffs (distant steel mass)
  const vise = sh(new THREE.Mesh(new THREE.BoxGeometry(30, 34, 14), std('#6F7A86', { metalness: 0.2, roughness: 0.6 }))); vise.position.set(-50, 17, -95); g.add(vise);
  const jaw = sh(new THREE.Mesh(new THREE.BoxGeometry(10, 26, 14), std('#59646F', { metalness: 0.2, roughness: 0.6 }))); jaw.position.set(-28, 13, -95); g.add(jaw);

  // sawdust motes (animated by caller via g.userData.motes)
  const N = 220, pos = new Float32Array(N * 3);
  for (let i = 0; i < N; i++) { pos[i * 3] = -10 + rnd() * 80; pos[i * 3 + 1] = rnd() * 14; pos[i * 3 + 2] = -20 + rnd() * 40; }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const motes = new THREE.Points(geo, new THREE.PointsMaterial({ color: '#FFE9B8', size: 0.22, transparent: true, opacity: 0.75, depthWrite: false })); g.add(motes);
  g.userData.motes = { obj: motes, base: pos.slice() };
  g.userData.update = (t) => {
    const p = motes.geometry.attributes.position, b = g.userData.motes.base;
    for (let i = 0; i < N; i++) { p.array[i * 3] = b[i * 3] + Math.sin(t * 0.4 + i) * 1.2; p.array[i * 3 + 1] = (b[i * 3 + 1] + t * 0.5 + i * 0.1) % 14; }
    p.needsUpdate = true;
  };
  return g;
}
