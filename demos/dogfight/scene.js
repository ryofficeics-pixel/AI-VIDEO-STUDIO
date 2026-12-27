import * as THREE from 'three';
import * as F from './flight.js';
const { clamp, smooth } = F;
const V = (a) => new THREE.Vector3(a[0], a[1], a[2]);
const W = +(new URLSearchParams(location.search).get('w') || 1920), H = W * 9 / 16;
const renderer = new THREE.WebGLRenderer({ canvas: document.getElementById('c'), antialias: true, preserveDrawingBuffer: true });
renderer.setSize(W, H, false);
renderer.outputColorSpace = THREE.LinearSRGBColorSpace; // shaders write display colours directly
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(55, 16 / 9, 1, 30000);
const SUN = new THREE.Vector3(0.83, 0.2, -0.52).normalize();
const uni = { sun: { value: SUN }, time: { value: 0 }, flash: { value: new THREE.Vector4(0, -999, 0, 0) } };

// ---------- shared GLSL ----------
const COMMON = `
uniform vec3 sun; uniform float time; uniform vec4 flash;
float hash(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
float noise(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f);
  return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y); }
float fbm(vec2 p){ float s=0.,a=.5; for(int i=0;i<4;i++){ s+=a*noise(p); p=p*2.03+17.1; a*=.5;} return s; }
vec3 skyCol(vec3 d){
  float h=clamp(d.y,0.,1.), s=max(dot(d,sun),0.);
  vec3 c=mix(vec3(.80,.66,.62),vec3(.27,.45,.72),pow(h,.45)); c=mix(c,vec3(.07,.16,.38),smoothstep(.3,1.,h));
  c+=vec3(1.,.50,.20)*pow(s,6.)*.45*(1.-h*.7)+vec3(1.,.75,.45)*pow(s,80.)*.55+vec3(1.,.95,.82)*smoothstep(.9993,.9998,s)*1.3;
  return c;
}
vec3 fogIt(vec3 c, vec3 wp){
  vec3 v=wp-cameraPosition; float dist=length(v); vec3 d=v/dist;
  float f=1.-exp(-dist*.00016*(1.+1.2*exp(-max(wp.y,0.)/140.)));
  vec3 fc=skyCol(normalize(vec3(d.x,max(d.y,.015),d.z)));
  return mix(c,fc,f);
}
vec3 flashLight(vec3 wp){ float d=distance(wp,flash.xyz); return vec3(1.,.55,.2)*flash.w/(1.+d*d/1500.); }
`;
const VS = `varying vec3 wp; varying vec3 n; varying vec3 col;
void main(){ vec4 p=vec4(position,1.); vec3 nn=normal;
#ifdef USE_INSTANCING
 p=instanceMatrix*p; nn=mat3(instanceMatrix)*nn;
#endif
 wp=(modelMatrix*p).xyz; n=normalize(mat3(modelMatrix)*nn);
#ifdef USE_COLOR
 col=color;
#else
 col=vec3(1.);
#endif
 gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.); }`;
const mat = (frag, extra = {}, opts = {}) => new THREE.ShaderMaterial({ uniforms: { ...uni, ...extra },
  vertexShader: VS, fragmentShader: `varying vec3 wp; varying vec3 n; varying vec3 col;\n${COMMON}\n${frag}`, ...opts });

// ---------- sky ----------
const sky = new THREE.Mesh(new THREE.SphereGeometry(20000, 48, 24), mat(`void main(){
  vec3 d=normalize(wp-cameraPosition); vec3 c=skyCol(d);
  if(d.y>.01){ vec2 q=d.xz/(d.y+.08); float cl=smoothstep(.48,.85,fbm(q*1.6+vec2(3.,time*.004))+.25*fbm(q*6.)-.1);
    vec3 cc=mix(vec3(.62,.50,.58),vec3(1.,.78,.58),pow(max(dot(d,sun),0.),3.)+.25);
    c=mix(c,cc,cl*.65*smoothstep(.01,.12,d.y)); }
  gl_FragColor=vec4(c,1.); }`, {}, { side: THREE.BackSide, depthWrite: false }));
sky.renderOrder = -10; scene.add(sky);

// ---------- terrain ----------
const h2 = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };
function vn(x, y) { const i = Math.floor(x), j = Math.floor(y); let f = x - i, g = y - j; f = f * f * (3 - 2 * f); g = g * g * (3 - 2 * g);
  return (h2(i, j) * (1 - f) + h2(i + 1, j) * f) * (1 - g) + (h2(i, j + 1) * (1 - f) + h2(i + 1, j + 1) * f) * g; }
function ridged(x, y) { let s = 0, a = 0.55; for (let i = 0; i < 5; i++) { const r = 1 - Math.abs(vn(x, y) * 2 - 1); s += a * r * r; x = x * 2.07 + 5.3; y = y * 2.07 + 1.7; a *= 0.5; } return s; }
export function height(x, z) {
  const d = Math.abs(z - F.centre(x));
  const land = smooth(4050, 4700, x + 420 * (vn(z / 500, 3) - 0.5));
  const canyon = smooth(6000, 6900, x) * (1 - smooth(9100, 9900, x));
  const snow = smooth(9300, 10300, x);
  const floorW = 120 - 68 * canyon;
  const wall = smooth(floorW, floorW + 260 - 150 * canyon, d);
  const r = ridged(x / 420, z / 420);
  let h = 6 + 22 * vn(x / 160, z / 160) + wall * (60 + 190 * canyon + 120 * snow + (210 + 190 * snow) * r);
  h += canyon * smooth(floorW - 25, floorW + 30, d) * (60 * ridged(x / 110, z / 110) + 18 * vn(x / 28, z / 28));
  h += snow * 60 * r;
  // sea stacks
  const stack = Math.max(0, vn(x / 90 + 40, z / 90) - 0.8) * 5 * smooth(60, 120, d) * smooth(2800, 3300, x) * (1 - land);
  return -25 + land * (h + 25) + stack * 110;
}
const terrainMat = mat(`void main(){
  vec3 N=normalize(cross(dFdx(wp),dFdy(wp))); if(N.y<0.) N=-N;
  float nz=fbm(wp.xz*.045), big=fbm(wp.xz*.006);
  float strata=fbm(vec2(wp.y*.09+big*4.,(wp.x+wp.z)*.004));
  vec3 rock=mix(vec3(.20,.17,.16),vec3(.48,.36,.28),strata)*(.7+.6*nz);
  vec3 grass=mix(vec3(.07,.13,.07),vec3(.22,.24,.10),big)*(.75+.5*nz);
  vec3 c=mix(rock,grass,smoothstep(.55,.82,N.y));
  c=mix(c,vec3(.62,.52,.38),smoothstep(7.,2.,wp.y));
  float snow=smoothstep(9200.,10200.,wp.x+400.*(big-.5));
  float alt=smoothstep(330.,420.,wp.y+90.*(nz-.5));
  float s=max(snow*smoothstep(.38,.62,N.y+.35*nz), alt*smoothstep(.55,.75,N.y));
  c=mix(c,mix(c,vec3(.55,.62,.75),.35),snow*(1.-s));
  c=mix(c,vec3(.88,.90,.96)*(.9+.2*nz),s);
  float dif=max(dot(N,sun),0.);
  vec3 lit=c*(vec3(1.35,.95,.65)*dif*1.15+vec3(.30,.40,.60)*(.55+.45*N.y)+flashLight(wp)*2.);
  gl_FragColor=vec4(fogIt(lit,wp),1.); }`);
const zs = []; { for (let z = 0; z < 2600; z += z < 260 ? 9 : z < 600 ? 22 : 80) zs.push(z); }
const ZS = [...zs.slice(1).map(z => -z).reverse(), ...zs];
for (let x0 = 2400; x0 < 16400; x0 += 400) {
  const nx = 40, g = new THREE.BufferGeometry(), pos = [], idx = [];
  for (let i = 0; i <= nx; i++) { const x = x0 + i * 10, c = F.centre(x); for (const z of ZS) pos.push(x, height(x, z + c), z + c); }
  const m = ZS.length;
  for (let i = 0; i < nx; i++) for (let j = 0; j < m - 1; j++) { const a = i * m + j, b = a + m; idx.push(a, a + 1, b, b, a + 1, b + 1); }
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeBoundingSphere();
  scene.add(new THREE.Mesh(g, terrainMat));
}
// ---------- forest ----------
const treeMat = mat(`void main(){ vec3 N=normalize(n);
  float snow=smoothstep(9200.,10200.,wp.x);
  vec3 c=mix(vec3(.045,.10,.065),vec3(.09,.15,.07),noise(wp.xz*.07));
  c=mix(c,vec3(.75,.8,.9),snow*smoothstep(.2,.7,noise(wp.xz*.9+wp.y))*.8);
  vec3 lit=c*(vec3(1.5,1.,.65)*max(dot(N,sun),0.)*1.3+vec3(.35,.45,.65)+flashLight(wp)*2.);
  gl_FragColor=vec4(fogIt(lit,wp),1.); }`);
{ const cone = new THREE.ConeGeometry(1, 3.2, 6, 1, true); cone.translate(0, 1.6, 0);
  const d = new THREE.Object3D();
  for (let x0 = 4000; x0 < 12400; x0 += 400) {
    const list = [];
    for (let k = 0; k < 5200; k++) {
      const x = x0 + h2(k, x0) * 400, r = h2(x0, k * 1.7), z = F.centre(x) + (h2(k * 3.1, x0 + 9) < .5 ? -1 : 1) * r * r * 620;
      const y = height(x, z), slope = Math.abs(height(x + 6, z) - y) + Math.abs(height(x, z + 6) - y);
      if (y < 4 || y > 300 || slope > 11 || vn(x / 120, z / 120) < .3) continue;
      list.push([x, y, z, 3 + 3 * h2(k, k + x0)]);
    }
    const im = new THREE.InstancedMesh(cone, treeMat, list.length);
    list.forEach(([x, y, z, s], i) => { d.position.set(x, y - 1, z); d.scale.set(s, s * 1.15, s); d.rotation.y = i; d.updateMatrix(); im.setMatrixAt(i, d.matrix); });
    im.computeBoundingSphere(); scene.add(im);
  } }
// ---------- ocean ----------
const sea = new THREE.Mesh(new THREE.PlaneGeometry(40000, 40000, 1, 1).rotateX(-Math.PI / 2), mat(`
 float wv(vec2 p){ return noise(p*.035+time*vec2(.35,.2))*1.6+noise(p*.11-time*vec2(.5,.7))*.6+noise(p*.37+time*1.3)*.18; }
 void main(){
  vec2 p=wp.xz; float dist=length(wp-cameraPosition), e=.7;
  float h=wv(p); vec3 N=normalize(vec3(-(wv(p+vec2(e,0))-h)/e*2.2,1.,-(wv(p+vec2(0,e))-h)/e*2.2));
  N=normalize(mix(N,vec3(0,1,0),smoothstep(300.,4000.,dist)*.85));
  vec3 v=normalize(wp-cameraPosition), r=reflect(v,N); r.y=abs(r.y);
  float fr=.03+.97*pow(1.-max(dot(-v,N),0.),5.);
  vec3 c=mix(vec3(.015,.075,.12),vec3(.03,.16,.19),h*.4);
  c=mix(c,skyCol(r),fr)+vec3(1.,.7,.4)*pow(max(dot(r,sun),0.),220.)*2.;
  c=mix(c,vec3(.85,.88,.9),smoothstep(1.75,2.15,h)*.55*(1.-smoothstep(500.,1500.,dist)));
  c+=flashLight(wp);
  gl_FragColor=vec4(fogIt(c,wp),1.); }`));
scene.add(sea);

// ---------- sprites (clouds, smoke, fire, spray) as one instanced billboard batch ----------
function puffBatch(max, additive) {
  const g = new THREE.InstancedBufferGeometry(); const q = new THREE.PlaneGeometry(2, 2);
  g.index = q.index; g.attributes.position = q.attributes.position; g.attributes.uv = q.attributes.uv;
  const off = new THREE.InstancedBufferAttribute(new Float32Array(max * 4), 4), rgba = new THREE.InstancedBufferAttribute(new Float32Array(max * 4), 4);
  g.setAttribute('off', off); g.setAttribute('rgba', rgba);
  const m = new THREE.ShaderMaterial({ uniforms: uni, transparent: true, depthWrite: false,
    blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending,
    vertexShader: `attribute vec4 off; attribute vec4 rgba; varying vec4 c; varying vec2 u; varying vec3 wp; varying float seed;
      void main(){ c=rgba; u=uv*2.-1.; seed=fract(off.x*.013+off.z*.017); wp=off.xyz; vec4 mv=viewMatrix*vec4(off.xyz,1.);
        mv.xy+=position.xy*off.w; gl_Position=projectionMatrix*mv; }`,
    fragmentShader: `varying vec4 c; varying vec2 u; varying vec3 wp; varying float seed; ${COMMON}
      void main(){ float r=length(u); if(r>1.) discard;
        float a=smoothstep(1.,.15,r+(noise(u*2.6+seed*40.)-.5)*.9)*c.a; a*=smoothstep(3.,25.,distance(wp,cameraPosition));
        vec3 col=c.rgb; ${additive ? '' : 'col*=.82+.3*(u.y*.5+.5)+.2*noise(u*4.+seed*9.); col=fogIt(col,wp);'}
        gl_FragColor=vec4(col,a); }` });
  const mesh = new THREE.Mesh(g, m); mesh.frustumCulled = false; mesh.renderOrder = additive ? 3 : 2; scene.add(mesh);
  let list = [];
  return { add: (p, s, c, a) => { if (a > .004 && list.length < max) list.push([p[0], p[1], p[2], s, c[0], c[1], c[2], a]); },
    flush: (cam) => {
      if (!additive) list.sort((a, b) => d2(b, cam) - d2(a, cam));
      list.forEach((e, i) => { off.array.set(e.slice(0, 4), i * 4); rgba.array.set(e.slice(4), i * 4); });
      g.instanceCount = list.length; off.needsUpdate = rgba.needsUpdate = true; list = [];
    } };
}
const d2 = (e, c) => (e[0] - c.x) ** 2 + (e[1] - c.y) ** 2 + (e[2] - c.z) ** 2;
const smoke = puffBatch(5000, false), fire = puffBatch(3000, true);
const clouds = [];
for (let i = 0; i < 300; i++) {
  const x = -600 + h2(i, 1) * 4200, z = (h2(i, 2) - .5) * 2200, y = 560 + h2(i, 3) * 130 + (i % 7 === 0 ? 270 : 0);
  if (Math.abs(z) < 130 && y > 700) continue;
  const n = i % 7 === 0 ? 3 : 5;
  for (let k = 0; k < n; k++) clouds.push([[x + (h2(i, k + 5) - .5) * 150, y + h2(k, i) * 40, z + (h2(k + 9, i) - .5) * 150], 55 + 60 * h2(i + k, 7), .55 + .25 * h2(k, i + 3)]);
}

// ---------- jets ----------
function tri(shape, t) { const g = new THREE.ExtrudeGeometry(new THREE.Shape(shape.map(p => new THREE.Vector2(p[0], p[1]))), { depth: t, bevelEnabled: false }); g.translate(0, 0, -t / 2); return g; }
function jet(body, accent) {
  const jm = (c, spec = .5) => mat(`uniform vec3 base; void main(){ vec3 N=normalize(n); if(!gl_FrontFacing) N=-N;
    vec3 v=normalize(cameraPosition-wp); float dif=max(dot(N,sun),0.); vec3 r=reflect(-v,N);
    float panel=1.-.12*step(.94,fract(wp.x*.0)+noise(wp.xz*1.3));
    vec3 c=base*(vec3(1.4,1.,.7)*dif+vec3(.30,.40,.62)*(.7+.3*N.y)+flashLight(wp)*3.)*panel;
    c+=skyCol(r)*(.06+.5*pow(1.-max(dot(N,v),0.),3.))*${spec.toFixed(2)}+vec3(1.,.8,.55)*pow(max(dot(r,sun),0.),40.)*${spec.toFixed(2)};
    gl_FragColor=vec4(fogIt(c,wp),1.); }`, { base: { value: new THREE.Vector3(...c) } }, { side: THREE.DoubleSide });
  const g = new THREE.Group(), mb = jm(body), ma = jm(accent), dark = jm([.04, .04, .05]), glass = jm([.10, .07, .03], 1.6);
  const add = (geo, m, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); g.add(o); return o; };
  // fuselage: nose toward +x
  const prof = [[0, -8], [.75, -7.9], [1.05, -5], [1.25, -1], [1.1, 2], [.85, 4.5], [.5, 7], [.18, 8.8], [0, 9.6]].map(p => new THREE.Vector2(p[0], p[1]));
  add(new THREE.LatheGeometry(prof, 20).rotateZ(-Math.PI / 2), mb).scale.set(1, .72, 1.05);
  add(new THREE.SphereGeometry(1, 20, 12), glass, 3.4, .72, 0).scale.set(2.1, .62, .58);
  for (const s of [-1, 1]) {
    add(tri([[3.4, 0], [-4.2, s * 6.9], [-5.8, s * 6.9], [-5.2, 0]], .16).rotateX(Math.PI / 2), mb, 0, -.05, s * .5);
    add(tri([[5.6, 0], [1, s * 1.7], [-1, s * 1.7], [-1, 0]], .14).rotateX(Math.PI / 2), mb, 0, .05, s * .65);
    add(tri([[-4.6, 0], [-7.6, s * 3.3], [-8.7, s * 3.3], [-7.8, 0]], .12).rotateX(Math.PI / 2), mb, 0, -.1, s * .8);
    const fin = add(tri([[-3.2, 0], [-6.9, 3.1], [-8.2, 3.1], [-7.4, 0]], .13), mb, 0, .5, s * .95); fin.rotation.x = s * .42;
    const tip = add(tri([[-6.0, 2.35], [-6.9, 3.1], [-8.2, 3.1], [-8.0, 2.35]], .16), ma, 0, .5, s * .95); tip.rotation.x = s * .42;
    add(new THREE.BoxGeometry(1.7, .2, .5), ma, -4.9, -.05, s * 7.35);
    add(new THREE.CylinderGeometry(.11, .11, 3.2, 8).rotateZ(Math.PI / 2), dark, -4.6, -.35, s * 4.6);
    add(new THREE.BoxGeometry(4.6, .9, .8), mb, -.6, -.45, s * 1.15);
    add(new THREE.BoxGeometry(.1, .7, .65), dark, 1.72, -.45, s * 1.15);
    add(new THREE.CylinderGeometry(.62, .5, 1.3, 16, 1, true).rotateZ(-Math.PI / 2), dark, -8.3, 0, s * .58);
  }
  add(new THREE.BoxGeometry(2.6, .06, 2.3), ma, -2.4, .9, 0);
  const flames = [];
  for (const s of [-1, 1]) for (const [r, len, c] of [[.56, 6.5, [1, .38, .12]], [.32, 3.6, [.7, .75, 1]]]) {
    const geo = new THREE.ConeGeometry(r, len, 16, 1, true).rotateZ(Math.PI / 2).translate(-len / 2, 0, 0);
    const m = mat(`uniform vec3 base; uniform float len; void main(){ float k=clamp((wp.x*0.+col.r),0.,1.);
      gl_FragColor=vec4(base*(1.6-1.2*k)*(1.+.3*noise(vec2(k*14.-time*60.,time*9.))),(1.-k)*.85); }`,
      { base: { value: new THREE.Vector3(...c) }, len: { value: len } },
      { transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, vertexColors: true });
    const p = geo.attributes.position, cols = []; for (let i = 0; i < p.count; i++) cols.push(-p.getX(i) / len, 0, 0);
    geo.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3));
    flames.push(add(geo, m, -8.6, 0, s * .58));
  }
  g.userData.flames = flames; scene.add(g); return g;
}
const heroJet = jet([.42, .47, .55], [.75, .05, .04]);
const foes = [0, 1, 2].map(() => jet([.075, .075, .09], [1.0, .38, .02]));

// ---------- tracers, missiles, debris ----------
const beamGeo = new THREE.CylinderGeometry(.16, .16, 1, 5).rotateZ(Math.PI / 2);
const tracers = Array.from({ length: 160 }, () => { const m = new THREE.Mesh(beamGeo, new THREE.MeshBasicMaterial({ color: 0xffd27a, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })); m.visible = false; scene.add(m); return m; });
const missiles = Array.from({ length: 4 }, () => { const m = new THREE.Mesh(new THREE.CylinderGeometry(.22, .22, 3.4, 8).rotateZ(Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xd8d8d8 })); scene.add(m); return m; });
const debris = Array.from({ length: 90 }, (_, i) => { const m = new THREE.Mesh(tri([[0, 0], [1.6 + h2(i, 1) * 2, .3], [.4, 1 + h2(i, 2) * 1.6]], .2), new THREE.MeshBasicMaterial({ color: 0x0d0b0b })); scene.add(m); return m; });

const add3 = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
const foePos = (i, t) => F.bandit(i, Math.min(t, F.DEATHS[i]));
function basis(att) {
  const f = V(att.fwd).normalize(), r = new THREE.Vector3().crossVectors(f, new THREE.Vector3(0, 1, 0)).normalize(), u = new THREE.Vector3().crossVectors(r, f);
  const q = new THREE.Quaternion().setFromAxisAngle(f, att.bank); r.applyQuaternion(q); u.applyQuaternion(q);
  return { f, r, u };
}
function orient(o, att) { const { f, r, u } = basis(att); o.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(f, u, r)); o.position.copy(V(att.pos)); return { f, r, u }; }
const local = (b, pos, x, y, z) => [pos[0] + b.f.x * x + b.u.x * y + b.r.x * z, pos[1] + b.f.y * x + b.u.y * y + b.r.y * z, pos[2] + b.f.z * x + b.u.z * y + b.r.z * z];

// missiles: [launch, hit, from(t), target(t)]
const MISSILES = [
  [18.4, 21.3, t => F.bandit(1, t), t => add3(F.hero(t - .34), [0, -14, 8])],
  [48.3, F.DEATHS[1], t => F.hero(t), t => F.bandit(1, t)],
  [55.0, F.DEATHS[2], t => F.hero(t), t => F.bandit(2, t)],
];
function missilePos(m, t) {
  const [a, b, from, to] = m, k = clamp((t - a) / (b - a)), s = k * k * (3 - 2 * k) * .5 + k * k * .5;
  const p = from(a), q = to(t), sw = Math.sin(k * Math.PI) * 22;
  return [p[0] + (q[0] - p[0]) * s, p[1] + (q[1] - p[1]) * s + sw * .3 * Math.sin(k * 9) - 3 * (1 - k), p[2] + (q[2] - p[2]) * s + sw * Math.sin(k * 7)];
}
function explosion(t, t0, p, size, vel) {
  const a = t - t0; if (a < 0 || a > 7) return;
  for (let i = 0; i < 70; i++) {
    const dir = [h2(i, t0) - .5, h2(i, t0 + 1) - .42, h2(i, t0 + 2) - .5], sp = (1 - Math.exp(-a * 3)) * size * (.5 + 1.6 * h2(i, 5));
    const drift = (1 - Math.exp(-a * 1.6)) / 1.6 * .28;
    const q = [p[0] + dir[0] * sp + vel[0] * drift, p[1] + dir[1] * sp + vel[1] * drift + a * 3, p[2] + dir[2] * sp + vel[2] * drift];
    if (a < 1.5) fire.add(q, size * (.22 + a * .25) * (.5 + h2(i, 9)), [1, .5 - a * .2, .14 - a * .08], clamp(.55 - a * .38));
    if (i % 2 === 0) { const g = .06 + .1 * h2(i, 3); smoke.add(q, size * (.2 + a * .2), [g + .25 * Math.exp(-a * 3), g, g], clamp(a * 3) * clamp(.8 - a / 8)); }
  }
  if (a < .35) fire.add(p, size * (2 + a * 9), [1, .85, .6], 1 - a / .35);
  for (let i = 0; i < 24; i++) {
    const q = [p[0] + vel[0] * .3 * Math.min(a, 2) + (h2(i, t0 + 4) - .5) * a * 80, p[1] + (h2(i, t0 + 5) - .3) * a * 60 - 18 * a * a, p[2] + vel[2] * .3 * Math.min(a, 2) + (h2(i, t0 + 6) - .5) * a * 80];
    if (a < 3 && i < 12) for (let k = 0; k < 4; k++) fire.add([q[0] - k * 1.5, q[1] + k * 1.2, q[2]], 2.4 - k * .4, [1, .45, .1], .7 * clamp(1 - a / 3));
  }
}

function frame(t) {
  uni.time.value = t; uni.flash.value.set(0, -999, 0, 0);
  const ha = F.attitude(F.hero, t, F.heroRoll), hb = orient(heroJet, ha);
  const fa = [0, 1, 2].map(i => F.attitude(s => F.bandit(i, s), Math.min(t, F.DEATHS[i] - .1), null));
  const fb = fa.map((a, i) => { if (t < F.DEATHS[i]) a.pos = F.bandit(i, t); const b = orient(foes[i], a); foes[i].visible = t < F.DEATHS[i]; return b; });
  [heroJet, ...foes].forEach((j, n) => j.userData.flames.forEach((f, i) => { const k = .8 + .25 * h2(Math.floor(t * 60), i + n * 7) + (n === 0 && t > 52.5 ? .5 : 0); f.scale.set(k, 1, 1); }));

  // trails: wingtip vapour and exhaust haze, plus damage smoke
  const jets = [[F.hero, F.heroRoll, 0, 99], ...[0, 1, 2].map(i => [s => F.bandit(i, s), null, i + 1, F.DEATHS[i]])];
  for (const [fn, roll, n, death] of jets) {
    if (t >= death) continue;
    for (let k = 1; k < 46; k++) {
      const s = Math.floor(t * 40) / 40 - k / 40, a = F.attitude(fn, s, roll), b = basis(a), age = t - s;
      for (const side of [-1, 1]) {
        smoke.add(local(b, a.pos, -5.5, 0, side * 7.4), .28 + age * .9, [.95, .93, .92], .34 * (1 - age / 1.15));
        if (k < 14) fire.add(local(b, a.pos, -9.5, 0, side * .6), .5 + age * 1.5, [.9, .4, .2], .12 * (1 - age / .35));
      }
    }
  }
  // clouds
  for (const [p, s, a] of clouds) if (Math.abs(p[0] - ha.pos[0]) < 2600) smoke.add(p, s, [.93, .80, .76], a * .8);
  // spray behind jets skimming the sea
  for (const [fn, , n, death] of jets) for (let k = 0; k < 60; k++) {
    const s = Math.floor(t * 30) / 30 - k / 30, age = t - s; if (s >= death) continue;
    const p = fn(s); if (p[1] > 55 || height(p[0], p[2]) > 0) continue;
    const power = clamp((55 - p[1]) / 30);
    for (const side of [-1, 1]) smoke.add([p[0] - 14, 1 + age * 9 * (1 - age / 3), p[2] + side * (4 + age * 10 + 3 * h2(k, side + n))], 2 + age * 7, [.92, .95, .98], .5 * power * (1 - age / 2));
  }
  // guns: [bandit, start, end]
  let ti = 0;
  for (const [i, a, b] of [[0, 11.5, 13], [2, 15.8, 17.6], [0, 26, 27.6], [2, 32, 33.6], [1, 41.5, 43.2], [2, 52, 53.2], [-1, 46.6, 48]]) {
    const gun = s => i < 0 ? F.hero(s) : F.bandit(i, s), tgt = s => i < 0 ? F.bandit(1, s) : F.hero(s);
    for (let s = a; s < b; s += 1 / 14) {
      const age = t - s; if (age < 0 || age > .5 || ti > 156) continue;
      const p = gun(s), q = tgt(s + .2), jx = (h2(s, 1) - .5) * 18, jy = (h2(s, 2) - .5) * 14, jz = (h2(s, 3) - .5) * 18;
      const dir = V([q[0] - p[0] + jx, q[1] - p[1] + jy, q[2] - p[2] + jz]).normalize();
      const v = i < 0 ? ha.fwd : fa[i].fwd, carry = V(v).multiplyScalar(1 / .16);
      for (const side of [-1.4, 1.4]) {
        const m = tracers[ti++]; const pos = V(p).addScaledVector(carry, age).addScaledVector(dir, 12 + age * 750); pos.z += side;
        m.position.copy(pos); m.scale.set(16, 1, 1); m.quaternion.setFromUnitVectors(new THREE.Vector3(1, 0, 0), carry.clone().addScaledVector(dir, 750).sub(carry).normalize()); m.visible = true;
      }
      if (age < .06) fire.add(add3(p, dir.toArray(), 10), 2.6, [1, .75, .35], .8);
    }
  }
  for (; ti < tracers.length; ti++) tracers[ti].visible = false;
  // missiles
  MISSILES.forEach((m, i) => {
    const [a, b] = m, on = t >= a && t < b; missiles[i].visible = on;
    if (on) { const p = missilePos(m, t), q = missilePos(m, t + .02); missiles[i].position.copy(V(p)); missiles[i].quaternion.setFromUnitVectors(new THREE.Vector3(1, 0, 0), V(q).sub(V(p)).normalize()); fire.add(p, 3.4, [1, .7, .35], .95); }
    for (let s = a; s < Math.min(t, b); s += 1 / 70) { const age = t - s; if (age > 2.6) continue; const p = missilePos(m, s);
      smoke.add([p[0] + (h2(s, 1) - .5) * age * 4, p[1] + (h2(s, 2) - .5) * age * 4, p[2] + (h2(s, 3) - .5) * age * 4], .7 + age * 2.6, [.82, .78, .76], .55 * (1 - age / 2.6)); }
  });
  missiles[3].visible = false;
  // flares
  for (let k = 0; k < 14; k++) for (const side of [-1, 1]) {
    const s = 19.4 + k * .11, age = t - s; if (age < 0 || age > 2.2) continue;
    const p = F.hero(s), v = F.attitude(F.hero, s).fwd.map(x => x / .16);
    for (let j = 0; j < 7; j++) { const a = age - j * .035; if (a < 0) break; const d = (1 - Math.exp(-a * 1.4)) / 1.4;
      const q = [p[0] + v[0] * d * .75, p[1] - 5 * a - 7 * a * a, p[2] + v[2] * d * .75 + side * (26 * d + k * .4)];
      if (j === 0) fire.add(q, 3.6, [1, .85, .6], clamp(1 - age / 2.2));
      else { fire.add(q, 1.5, [1, .5, .15], .5 * clamp(1 - age / 2.2)); smoke.add(q, 1 + j * .35, [.9, .86, .84], .25); } }
  }
  // explosions
  const booms = [[21.3, missilePos(MISSILES[0], 21.3), 13, 0], ...F.DEATHS.map((d, i) => [d, F.bandit(i, d), 24, i === 0 ? .25 : 1])];
  let di = 0;
  for (const [t0, p, size, keep] of booms) {
    const v = F.attitude(F.hero, t0).fwd.map(x => x / .16 * keep);
    explosion(t, t0, p, size, v);
    const a = t - t0;
    if (a >= 0 && a < 1.2) uni.flash.value.set(p[0], p[1], p[2], 3.5 * Math.exp(-a * 3));
    if (size > 20) for (let i = 0; i < 30; i++, di++) { const m = debris[di]; m.visible = a >= 0 && a < 5; if (!m.visible) continue;
      const d = (1 - Math.exp(-a * .9)) / .9 * .55;
      m.position.set(p[0] + v[0] * d + (h2(i, t0) - .5) * a * 70, p[1] + v[1] * d + (h2(i, t0 + 1) - .35) * a * 55 - 9 * a * a, p[2] + v[2] * d + (h2(i, t0 + 2) - .5) * a * 70);
      m.rotation.set(a * 9 * h2(i, 2), a * 7 * h2(i, 3), i);
      if (i < 6) for (let k = 0; k < 9; k++) smoke.add([m.position.x - v[0] * .004 * k, m.position.y + k * 2.2, m.position.z], 1.5 + k * .6, [.1, .09, .09], .5 * (1 - k / 9) * (1 - a / 5));
    }
  }
  // sea splash
  { const a = t - 21.3; if (a > 0 && a < 3) { const p = booms[0][1]; for (let i = 0; i < 40; i++) smoke.add([p[0] + (h2(i, 4) - .5) * 40 * a, Math.max(1, (20 + 45 * h2(i, 5)) * a - 24 * a * a), p[2] + (h2(i, 6) - .5) * 40 * a], 3 + 4 * a, [.92, .95, .98], .7 * (1 - a / 3)); } }

  // camera
  const [ahead, right, up, fov, lookAhead] = F.camKey(t);
  const f = V(F.attitude(F.hero, t).fwd); f.y *= .6; f.normalize();
  const r = new THREE.Vector3().crossVectors(f, new THREE.Vector3(0, 1, 0)).normalize(), H0 = V(ha.pos);
  const cam = H0.clone().addScaledVector(f, ahead).addScaledVector(r, right); cam.y += up;
  const narrow = smooth(6100, 6800, cam.x) * (1 - smooth(9200, 9800, cam.x)), c = F.centre(cam.x);
  if (narrow > 0) cam.z += (clamp(cam.z, c - 46, c + 46) - cam.z) * narrow;
  cam.y = Math.max(cam.y, height(cam.x, cam.z) + 8, 5);
  const look = H0.clone().addScaledVector(f, lookAhead * .35);
  for (const [i, w] of F.focus(t)) if (w > 0) look.lerp(V(foePos(i, t)), w * .7);
  let shake = .06;
  for (const [t0] of booms) if (t > t0) shake += 1.3 * Math.exp(-(t - t0) * 3);
  shake += .25 * (cam.y < 40 ? 1 : 0) + .2 * narrow;
  cam.x += Math.sin(t * 53) * shake * .3; cam.y += Math.sin(t * 41 + 1) * shake * .4; cam.z += Math.sin(t * 47 + 2) * shake * .3;
  camera.position.copy(cam); camera.up.set(0, 1, 0); camera.fov = fov; camera.updateProjectionMatrix(); camera.lookAt(look);
  camera.rotateZ(-.22 * Math.atan(ha.fwd[2] * 0) + clamp(F.attitude(F.hero, t).bank, -.8, .8) * .22);
  sky.position.copy(cam); sea.position.set(cam.x, 0, cam.z);
  smoke.flush(cam); fire.flush(cam);
  renderer.render(scene, camera);
}
window.renderFrame = (t) => { frame(t); return document.getElementById('c').toDataURL('image/jpeg', .94); };
window.ready = true;
