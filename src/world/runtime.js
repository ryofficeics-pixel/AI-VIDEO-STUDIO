// Episode runtime: stage, lights, Benchlands, Pip, collider-matched solids, camera, captions, title/end card.
// An episode module supplies { solids, pip(t), moods, camera, bare?, build?(ctx) }; this file renders it. Browser only.
import { dyn } from './dyn.js';
import { mountExplainer } from './explainer.js';
import { createPip } from './pip.js';
import { buildBenchlands } from './benchlands.js';
import { actPip } from './acting.js';
import { at } from './sim.js';
import { ease, lerp } from './anim.js';
import { captionWindows } from '../story/captions.js';
const S = ease.smooth;
const CSS = `body{margin:0;background:#EBCB93}canvas{position:absolute;inset:0;width:100%;height:100%}.ui{position:absolute;inset:0;pointer-events:none;font-family:'Nunito',sans-serif}
.ep{position:absolute;left:54px;top:70px;font-family:'Bebas Neue',sans-serif;font-size:58px;letter-spacing:.1em;color:#FFF8E7;text-shadow:0 4px 0 #7A3B66;opacity:0}
.sub{position:absolute;left:60px;right:60px;bottom:210px;text-align:center;font-weight:900;font-size:60px;line-height:1.12;color:#fff;text-shadow:0 0 6px #3a1d33,0 4px 0 #7A3B66,0 0 18px rgba(58,29,51,.8);opacity:0}
.sub.n{color:#C9F7EC;font-style:italic}.end{position:absolute;left:0;right:0;top:760px;text-align:center;font-family:'Bebas Neue',sans-serif;font-size:120px;letter-spacing:.06em;color:#FFE27A;text-shadow:0 8px 0 #7A3B66;opacity:0}
.end small{display:block;font-size:48px;color:#FFF8E7;letter-spacing:.2em}`;
export function startEpisode(T, { story, timing, ep }) {
  const W = 1080, H = 1920, dur = story.duration;
  document.head.appendChild(Object.assign(document.createElement('style'), { textContent: CSS }));
  document.body.innerHTML = `<canvas id="c" width="${W}" height="${H}"></canvas><div class="ui" id="ui"><div class="ep" id="ep"></div><div id="subs"></div><div class="end" id="end"></div></div>`;
  const r = new T.WebGLRenderer({ canvas: document.getElementById('c'), antialias: true, preserveDrawingBuffer: true });
  r.setSize(W, H, false); r.shadowMap.enabled = true; r.shadowMap.type = T.PCFSoftShadowMap; r.toneMapping = T.ACESFilmicToneMapping; r.toneMappingExposure = 1.05;
  const bg = ep.bg || '#EBCB93', sc = new T.Scene(); sc.background = new T.Color(bg); sc.fog = new T.Fog(bg, 40, 150);
  const key = new T.DirectionalLight(ep.keyColor || '#FFE2B0', ep.keyIntensity ?? 3.4); key.castShadow = true; key.shadow.mapSize.set(4096, 4096); key.shadow.radius = 3; key.shadow.bias = -0.0004;
  Object.assign(key.shadow.camera, { left: -32, right: 32, top: 32, bottom: -32, near: 1, far: 120 }); key.position.set(18, 34, 24); sc.add(key, key.target);
  const rim = new T.DirectionalLight('#9ED0FF', 1.0); rim.position.set(-20, 14, -20); sc.add(rim);
  const hemi = new T.HemisphereLight('#D6E6FF', '#B8864F', ep.hemi ?? 1.0); sc.add(hemi);
  const world = buildBenchlands(T, { bare: ep.bare !== false }); sc.add(world);
  const std = (c, o = {}) => new T.MeshStandardMaterial({ color: c, roughness: 0.6, ...o });
  const sh = (m) => { m.castShadow = m.receiveShadow = true; return m; };
  // solids → meshes that are exactly the collision proxies (what is tested is what is seen)
  const meshes = ep.solids.filter((s) => !s.invisible).map((s) => {
    const g = s.shape === 'cyl' ? new T.CylinderGeometry(s.r, s.r * (s.taper ?? 1), s.h, 48) : new T.BoxGeometry(s.hx * 2, s.h, s.hz * 2);
    const m = sh(new T.Mesh(g, std(s.color || '#C9A66B', { roughness: s.roughness ?? 0.55, metalness: s.metal ?? 0, side: s.shape === 'cyl' && s.open ? T.DoubleSide : T.FrontSide }))); sc.add(m); return { s, m };
  });
  const pip = createPip(T); pip.root.rotation.order = 'YXZ'; pip.tail.visible = false; sc.add(pip.root);
  const cam = new T.PerspectiveCamera(55, W / H, 0.1, 400);
  const ctx = { T, sc, std, sh, world, pip, cam, key, hemi, W, H };
  const extra = ep.build ? ep.build(ctx) : null;
  const CK = ep.camera, camAt = (t) => { let i = 0; while (i < CK.length - 2 && t > CK[i + 1][0]) i++; const a = CK[i], b = CK[i + 1], u = S(Math.min(1, Math.max(0, (t - a[0]) / Math.max(1e-3, b[0] - a[0])))); return { p: a[1].map((v, j) => lerp(v, b[1][j], u)), l: a[2].map((v, j) => lerp(v, b[2][j], u)), f: lerp(a[3], b[3], u) }; };
  const mood = (t) => ep.moods.reduce((m, x) => (t >= x[0] ? x[1] : m), 'neutral');
  gm.onFrame((t) => {
    for (const { s, m } of meshes) { const q = at(s, t); m.position.set(q.x, q.y0 + s.h / 2, q.z); if (q.ry) m.rotation.y = q.ry; m.visible = q.visible !== false; }
    const st = ep.pip(t); st.dyn = dyn(ep.pip, t); pip.root.position.set(st.x, st.y, st.z); pip.root.rotation.set(st.rx || 0, st.ry || 0, 0); pip.setFace(ep.mood ? ep.mood(t) : mood(t)); actPip(pip, st, t);
    if (extra) extra.update(t, st);
    if (ep.dim) { const d = ep.dim(t); key.intensity = (ep.keyIntensity ?? 3.4) * d; hemi.intensity = (ep.hemi ?? 1.0) * d; sc.background.set(bg).multiplyScalar(0.12 + 0.88 * d); sc.fog.color.copy(sc.background); }
    const c = camAt(t), shk = ep.shake ? ep.shake(t) : 0;
    cam.fov = c.f; cam.updateProjectionMatrix(); cam.position.set(c.p[0] + Math.sin(t * 91) * shk * 0.5, c.p[1] + Math.cos(t * 83) * shk * 0.5, c.p[2]); cam.lookAt(c.l[0], c.l[1], c.l[2]);
    world.userData.update(t); r.render(sc, cam);
  });
  const subs = document.getElementById('subs'), tl = gm.timeline('#ui');
  for (const w of captionWindows(story.lines, timing)) {
    const el = document.createElement('div'); el.className = 'sub' + (w.who === 'narrator' ? ' n' : ''); el.textContent = w.text; el.id = 'sub_' + w.id; subs.appendChild(el);
    tl.to('#sub_' + w.id, { opacity: 1, duration: w.fade }, w.in).to('#sub_' + w.id, { opacity: 0, duration: w.fade }, w.out);
  }
  document.getElementById('ep').textContent = `EP. ${story.id.slice(2, 4)} · ${story.title.toUpperCase()}`;
  document.getElementById('end').innerHTML = `${story.title.toUpperCase()}<small>PIP · THE BENCHLANDS</small>`;
  tl.to('#ep', { opacity: 1, duration: 0.4 }, 3.6).to('#ep', { opacity: 0, duration: 0.4 }, 6.6);
  if (ep.explainer) mountExplainer(ep.explainer, tl, timing, story); else tl.to('#end', { opacity: 1, duration: 0.5 }, dur - 1.8);
  if (ep.ui) ep.ui(tl);
  return ctx;
}
