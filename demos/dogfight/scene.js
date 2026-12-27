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
const SUN = new THREE.Vector3(0.83, 0.34, -0.45).normalize();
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
  c+=vec3(1.,.50,.20)*pow(s,6.)*.45*(1.-h*.7)+vec3(1.,.75,.45)*pow(s,80.)*.55+vec3(1.,.95,.82)*smoothstep(.9993,.9998,s)*4.;
  return c;
}
vec3 fogIt(vec3 c, vec3 wp){
  vec3 v=wp-cameraPosition; float dist=length(v); vec3 d=v/dist;
  float f=1.-exp(-dist*.00016*(1.+1.2*exp(-max(wp.y,0.)/140.)));
  vec3 fc=skyCol(normalize(vec3(d.x,max(d.y,.015),d.z)));
  return mix(c,fc,f);
}
float canyonLift(float x){ return 1.+.75*smoothstep(5800.,6800.,x)*(1.-smoothstep(9100.,9900.,x)); }
vec3 flashLight(vec3 wp){ float d=distance(wp,flash.xyz); return vec3(1.,.55,.2)*flash.w/(1.+d*d/1500.); }
`;
const VS = `varying vec2 vuv; varying vec3 op; varying vec3 wp; varying vec3 n; varying vec3 col;
void main(){ vec4 p=vec4(position,1.); vec3 nn=normal;
#ifdef USE_INSTANCING
 p=instanceMatrix*p; nn=mat3(instanceMatrix)*nn;
#endif
 vuv=uv; op=position; wp=(modelMatrix*p).xyz; n=normalize(mat3(modelMatrix)*nn);
#ifdef USE_COLOR
 col=color;
#else
 col=vec3(1.);
#endif
#ifdef USE_INSTANCING_COLOR
 col*=instanceColor;
#endif
 gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.); }`;
const mat = (frag, extra = {}, opts = {}) => new THREE.ShaderMaterial({ uniforms: { ...uni, ...extra },
  vertexShader: VS, fragmentShader: `varying vec2 vuv; varying vec3 op; varying vec3 wp; varying vec3 n; varying vec3 col;\n${COMMON}\n${frag}`, ...opts });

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
const terrainMat = mat(`
float tri(vec3 p, vec3 w, float f){ return fbm(p.zy*f)*w.x+fbm(p.xz*f)*w.y+fbm(p.xy*f)*w.z; }
void main(){
  vec3 N=normalize(n); float dist=distance(wp,cameraPosition);
  vec3 w=pow(abs(N),vec3(4.)); w/=w.x+w.y+w.z;
  float fine=1.-smoothstep(350.,1400.,dist);
  float e=.7, d0=tri(wp,w,.09);
  vec3 g=vec3(tri(wp+vec3(e,0,0),w,.09)-d0, tri(wp+vec3(0,e,0),w,.09)-d0, tri(wp+vec3(0,0,e),w,.09)-d0)/e;
  float bumpK=mix(5.,13.,1.-smoothstep(.6,.85,N.y));
  vec3 B=normalize(N-(g-N*dot(g,N))*bumpK*(.25+.75*fine));
  float nz=mix(.5,tri(wp,w,.35),fine), mid=tri(wp,w,.045), big=fbm(wp.xz*.006);
  float strata=fbm(vec2(wp.y*.11+big*5.+mid,(wp.x+wp.z)*.003));
  vec3 rock=mix(vec3(.13,.115,.11),vec3(.44,.34,.27),smoothstep(.25,.75,strata));
  rock=mix(rock,vec3(.33,.31,.29),smoothstep(.45,.7,big))*(.55+.9*mid)*(.7+.6*nz);
  rock*=1.-.45*smoothstep(.55,.7,tri(wp*vec3(1.,.18,1.),w,.14))*(1.-N.y);
  vec3 grass=mix(vec3(.045,.085,.04),vec3(.20,.20,.08),smoothstep(.3,.7,mid))*(.6+.8*nz);
  float gm=smoothstep(.62,.84,N.y+.25*(mid-.5));
  vec3 c=mix(rock,grass,gm);
  c=mix(c,vec3(.55,.45,.32)*(.7+.6*nz),smoothstep(8.,2.,wp.y));
  c*=mix(.45,1.,smoothstep(0.,2.5,wp.y));
  float snow=smoothstep(9200.,10200.,wp.x+400.*(big-.5));
  float alt=smoothstep(330.,420.,wp.y+90.*(mid-.5));
  float s=max(snow*smoothstep(.45,.68,B.y+.5*(mid-.5)+.1), alt*smoothstep(.55,.75,N.y));
  c=mix(c,mix(c,vec3(.45,.52,.66),.25),snow*(1.-s));
  c=mix(c,vec3(.84,.87,.93)*(.9+.2*nz),s);
  if(s>.01) B=normalize(mix(B,N,s*.7));
  float sh=col.r, ao=col.g;
  float dif=max(dot(B,sun),0.)*sh;
  vec3 lit=c*(vec3(1.55,1.05,.66)*dif*1.25+vec3(.38,.50,.76)*(.6+.4*B.y)*ao*canyonLift(wp.x)+vec3(.16,.11,.07)*max(0.,-dot(B.xz,sun.xz))*ao+flashLight(wp)*2.);
  gl_FragColor=vec4(fogIt(lit,wp),1.); }`, {}, { vertexColors: true });
function sunlit(x, y, z) {
  let s = 1;
  for (let d = 14; d < 900 && s > 0; d *= 1.33) { const gap = y + SUN.y * d - height(x + SUN.x * d, z + SUN.z * d); s = Math.min(s, clamp(gap / (d * .06) + .5)); }
  return s;
}
const zs = []; { for (let z = 0; z < 2600; z += z < 200 ? 5 : z < 420 ? 10 : z < 800 ? 28 : 100) zs.push(z); }
const ZS = [...zs.slice(1).map(z => -z).reverse(), ...zs];
for (let x0 = 2400; x0 < 16400; x0 += 400) {
  const nx = 64, g = new THREE.BufferGeometry(), pos = [], nor = [], colr = [], idx = [];
  for (let i = 0; i <= nx; i++) { const x = x0 + i * 400 / nx, c = F.centre(x); for (const dz of ZS) {
    const z = dz + c, y = height(x, z); pos.push(x, y, z);
    const l = height(x - 4, z), r = height(x + 4, z), b = height(x, z - 4), f = height(x, z + 4);
    const nn = new THREE.Vector3(l - r, 8, b - f).normalize(); nor.push(nn.x, nn.y, nn.z);
    const around = (height(x - 28, z) + height(x + 28, z) + height(x, z - 28) + height(x, z + 28)) / 4;
    colr.push(y < -10 ? 1 : sunlit(x, y + 1.5, z), clamp(1 - (around - y) / 40, .35, 1), 0);
  } }
  const m = ZS.length;
  for (let i = 0; i < nx; i++) for (let j = 0; j < m - 1; j++) { const a = i * m + j, b = a + m; idx.push(a, a + 1, b, b, a + 1, b + 1); }
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(colr, 3)); g.setIndex(idx); g.computeBoundingSphere();
  scene.add(new THREE.Mesh(g, terrainMat));
}
// ---------- forest ----------
let seedT = 7; const rnd = () => (seedT = (seedT * 16807) % 2147483647) / 2147483647;
function canvasTex(w, h, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); x.lineCap = 'round'; draw(x, w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.NoColorSpace; t.anisotropy = 4; return t; }
function needles(x, x0, y0, x1, y1, len, width) { // a twig covered in needles
  const dx = x1 - x0, dy = y1 - y0, L = Math.hypot(dx, dy), a = Math.atan2(dy, dx);
  for (let d = 0; d < L; d += 2.2) for (const side of [-1, 1]) { const px = x0 + dx * d / L, py = y0 + dy * d / L, q = a + side * (.75 + .5 * rnd()), l = len * (.55 + .6 * rnd()) * (1 - .45 * d / L), g = 90 + rnd() * 165 | 0;
    x.strokeStyle = `rgb(${g},${g},${g})`; x.lineWidth = width; x.beginPath(); x.moveTo(px, py); x.lineTo(px + Math.cos(q) * l, py + Math.sin(q) * l); x.stroke(); }
}
const branchTex = canvasTex(256, 128, (x) => { // trunk end at left, tip at right
  for (let i = 0; i < 13; i++) { const u = i / 13, bx = 6 + u * 215, side = i % 2 ? 1 : -1, l = (1 - u * .8) * 66 * (.7 + .5 * rnd()); needles(x, bx, 64, bx + l * .75, 64 + side * l * .72, 12, 2.1); }
  needles(x, 4, 64, 250, 64, 14, 2.3);
});
const treeTex = canvasTex(128, 256, (x) => {
  x.fillStyle = '#555'; x.fillRect(61, 40, 6, 216);
  for (let i = 0; i < 40; i++) { const u = i / 40, y = 236 - u * 222, w = (1 - u) * 56 + 4;
    for (const side of [-1, 1]) needles(x, 64, y - 6, 64 + side * w * (.6 + .5 * rnd()), y + 6 + rnd() * 9, 9, 1.8); }
  needles(x, 64, 40, 64, 3, 7, 1.6);
});
const leafFrag = `uniform sampler2D map;
void main(){ vec4 t=texture2D(map,vuv);
  vec2 tx=vuv*vec2(textureSize(map,0)); float mip=max(0.,.5*log2(max(dot(dFdx(tx),dFdx(tx)),dot(dFdy(tx),dFdy(tx)))));
  float bark=step(1.5,col.b);
  if(bark<.5 && t.a*(1.+mip*.45)<.42) discard;
  vec3 N=normalize(n);
  float snow=smoothstep(9200.,10200.,wp.x), var_=noise(wp.xz*.045), lum=.35+1.05*t.r;
  vec3 c=mix(vec3(.028,.064,.046),vec3(.10,.115,.048),var_)*lum;
  c=mix(c,vec3(.10,.075,.055)*(.5+noise(vec2(vuv.x*30.,wp.y*3.))),bark);
  c=mix(c,vec3(.74,.79,.90)*(.6+.5*t.r),snow*smoothstep(.5,.8,noise(wp.xz*1.3+wp.y*.9)+.25*col.g-.15)*(1.-bark));
  float sh=col.r, ao=col.g, dif=max(dot(N,sun)*.6+.4,0.)*sh;
  vec3 lit=c*(vec3(1.7,1.18,.68)*dif*1.5*(.35+.65*ao)+vec3(.50,.68,1.0)*(.35+.65*ao)*canyonLift(wp.x)+flashLight(wp)*2.);
  lit+=vec3(.22,.18,.05)*pow(max(dot(normalize(wp-cameraPosition),sun),0.),4.)*sh*ao*lum;
  gl_FragColor=vec4(fogIt(lit,wp),1.); }`;
const leaf = (tex) => mat(leafFrag, { map: { value: tex } }, { side: THREE.DoubleSide, vertexColors: true });
function quadGeo() { const pos = [], nor = [], uvs = [], colr = [], idx = [];
  return { quad(p, n, uv, ao, bark = 0) { const b = pos.length / 3; p.forEach((v, i) => { pos.push(...v); nor.push(...n[i]); uvs.push(...uv[i]); colr.push(1, ao[i], bark); }); idx.push(b, b + 1, b + 2, b, b + 2, b + 3); },
    done() { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
      g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(colr, 3)); g.setIndex(idx); return g; } }; }
function branchTree(seed) {
  seedT = seed; const q = quadGeo(), H0 = 4.2;
  for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283, b = (i + 1) / 6 * 6.283, p = (w, r, y) => [Math.cos(w) * r, y, Math.sin(w) * r], nn = w => [Math.cos(w), 0, Math.sin(w)];
    q.quad([p(a, .13, 0), p(b, .13, 0), p(b, .02, H0 * .93), p(a, .02, H0 * .93)], [nn(a), nn(b), nn(b), nn(a)], [[0, 0], [1, 0], [1, 1], [0, 1]], [.5, .5, .7, .7], 2); }
  const count = 52;
  for (let k = 0; k < count; k++) {
    const u = k / count, y = .55 + u * (H0 - .75) + (rnd() - .5) * .15, a = k * 2.39996 + rnd() * .5, len = (1.45 * (1 - u) + .28) * (.75 + .45 * rnd()), wid = len * .62, droop = len * (.22 + .25 * rnd()) * (1 - u * .7);
    const c = Math.cos(a), sn = Math.sin(a), at = (r, dy, side) => [c * r - sn * side, y + dy, sn * r + c * side];
    const nn = [c * .55, .83, sn * .55];
    q.quad([at(0, .12, -wid * .3), at(len, -droop, -wid / 2), at(len, -droop, wid / 2), at(0, .12, wid * .3)], [nn, nn, nn, nn], [[0, 0], [1, 0], [1, 1], [0, 1]], [.3 + .4 * u, 1, 1, .3 + .4 * u]);
  }
  for (const a of [0, Math.PI / 2]) { const c = Math.cos(a) * .42, sn = Math.sin(a) * .42, nn = [0, 1, 0];
    q.quad([[-c, H0 - 1.1, -sn], [c, H0 - 1.1, sn], [c, H0 + .2, sn], [-c, H0 + .2, -sn]], [nn, nn, nn, nn], [[0, .55], [1, .55], [1, 1], [0, 1]], [.8, .8, 1, 1]); }
  return q.done();
}
function cardTree() { const q = quadGeo();
  for (let k = 0; k < 3; k++) { const a = k * Math.PI / 3, c = Math.cos(a), sn = Math.sin(a), l = [-c * .7, .7, -sn * .7], r = [c * .7, .7, sn * .7];
    q.quad([[-c * 1.45, 0, -sn * 1.45], [c * 1.45, 0, sn * 1.45], [c * 1.45, 4.5, sn * 1.45], [-c * 1.45, 4.5, -sn * 1.45]], [l, r, r, l], [[0, 0], [1, 0], [1, 1], [0, 1]], [.45, .45, 1, 1]); }
  return q.done(); }
const forest = [];
{ const near = [branchTree(11), branchTree(29), branchTree(47)], far = cardTree(), nm = leaf(branchTex), fm = leaf(treeTex), d = new THREE.Object3D(), tint = new THREE.Color();
  const make = (geo, m, list) => { const im = new THREE.InstancedMesh(geo, m, list.length);
    list.forEach(([x, y, z, sc, sh, i], n) => { d.position.set(x, y - .6, z); d.scale.set(sc * (.8 + .4 * h2(i, 2)), sc * (.85 + .55 * h2(i, 8)), sc * (.8 + .4 * h2(i, 4))); d.rotation.set((h2(i, 5) - .5) * .09, i * 2.4, (h2(i, 6) - .5) * .09); d.updateMatrix(); im.setMatrixAt(n, d.matrix); im.setColorAt(n, tint.setRGB(sh, 1, 1, THREE.LinearSRGBColorSpace)); });
    im.computeBoundingSphere(); im.visible = false; scene.add(im); return im; };
  for (let x0 = 4000; x0 < 12400; x0 += 100) {
    const list = [];
    for (let k = 0; k < 2100; k++) {
      const x = x0 + h2(k, x0) * 100, r = h2(x0, k * 1.7), z = F.centre(x) + (h2(k * 3.1, x0 + 9) < .5 ? -1 : 1) * Math.pow(r, 1.7) * 600;
      const y = height(x, z), slope = Math.abs(height(x + 5, z) - y) + Math.abs(height(x, z + 5) - y);
      if (y < 4 || y > 300 || slope > 10 || vn(x / 120, z / 120) < .28) continue;
      list.push([x, y, z, 1.0 + 2.1 * Math.pow(h2(k, k + x0), 1.4), sunlit(x, y + 8, z), k + x0]);
    }
    forest.push({ x: x0 + 50, far: make(far, fm, list), near: near.map((g, v) => make(g, nm, list.filter((_, n) => n % 3 === v))) });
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
function mesh3(verts, idx) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3)); g.setIndex(idx); g.computeVertexNormals(); return g; }
function grid(rows, cols, fn) { const v = [], id = []; for (let i = 0; i <= rows; i++) for (let j = 0; j <= cols; j++) v.push(...fn(i / rows, j / cols));
  for (let i = 0; i < rows; i++) for (let j = 0; j < cols; j++) { const a = i * (cols + 1) + j, b = a + cols + 1; id.push(a, b, a + 1, b, b + 1, a + 1); } return mesh3(v, id); }
// lofted body from [x, halfWidth, halfHeight, centreY, squareness]
function loft(st, seg = 28) {
  const at = (u) => { const f = u * (st.length - 1), i = Math.min(Math.floor(f), st.length - 2), k = f - i; return st[i].map((v, j) => v + (st[i + 1][j] - v) * k); };
  return grid((st.length - 1) * 4, seg, (u, t) => { const [x, w, h, cy, p] = at(u), a = t * Math.PI * 2, c = Math.cos(a), s = Math.sin(a);
    return [x, cy + h * Math.sign(s) * Math.abs(s) ** p, w * Math.sign(c) * Math.abs(c) ** p]; });
}
// tapered airfoil surface: root/tip leading-edge x, chords, span vector
function foil(rx, rc, tx, tc, span, thick) {
  return grid(8, 24, (u, v) => { const le = rx + (tx - rx) * u, ch = rc + (tc - rc) * u, top = v < .5, k = top ? v * 2 : 2 - v * 2;
    const th = thick * (1 - .7 * u) * 2.6 * (Math.sqrt(k) - k) * (top ? 1 : -1);
    return [le - ch * k, span[1] * u + th, span[2] * u]; });
}
const jetFrag = `uniform vec3 base; uniform float spec; uniform float panels; uniform float dmg; uniform float jid;
float seam(float v, float s){ float f=abs(fract(v/s)-.5)*s; float aa=fwidth(v)*1.2; return 1.-smoothstep(.012,.012+aa,.5*s-f); }
void main(){ vec3 N=normalize(n); vec3 v=normalize(cameraPosition-wp); if(dot(N,v)<0.) N=-N;
  float dif=max(dot(N,sun),0.); vec3 r=reflect(-v,N);
  vec3 b=base;
  float blot=noise(op.xz*.9)*.6+noise(op.xz*4.+op.y*3.)*.4;
  b*=mix(1.,.82+.34*blot,panels);
  b*=mix(1.,.9+.2*noise(floor(vec2(op.x*.75,op.z*1.1))*7.3),panels*.4);
  float line=max(max(seam(op.x+.3*step(1.,abs(op.z)),1.35),seam(abs(op.z)+.4,1.7)),0.);
  b*=1.-.22*line*panels*(1.-smoothstep(40.,110.,distance(wp,cameraPosition)));
  b*=1.-.55*panels*smoothstep(-4.5,-8.5,op.x)*noise(op.xz*vec2(.8,3.));
  b=mix(b,b*1.35,panels*smoothstep(.55,.9,noise(vec2(op.x*.5,op.z*5.)))*.4);
  // grime, oil streaks, soot
  float grime=smoothstep(.42,.78,fbm(op.xz*.55+jid*7.)+.25*fbm(op.xy*2.1));
  b=mix(b,vec3(.085,.070,.052),grime*.6*panels);
  float streak=smoothstep(.55,.85,noise(vec2(op.z*6.+jid,op.x*.35)))*smoothstep(3.,-6.,op.x);
  b=mix(b,vec3(.035,.030,.026),streak*.65*panels);
  b*=1.-.3*panels*smoothstep(.6,.9,noise(op.xz*7.))*noise(op.xz*1.7);
  // battle damage: scorch patches, then holes with torn bright rims
  vec2 q=op.xz+vec2(op.y*.6,0.); q+=vec2(noise(op.xz*3.),noise(op.zx*3.+5.))*.22; vec2 cell=floor(q/1.7); float rh=hash(cell+jid*13.);
  vec2 ctr=(cell+.3+.4*vec2(hash(cell+3.+jid),hash(cell+9.+jid)))*1.7;
  float rad=.06+.17*hash(cell+21.)*hash(cell+31.), on=step(1.-.38*dmg,rh);
  float d=length((q-ctr)*vec2(.65,1.15))+(noise(q*13.)-.5)*.17;
  float scorch=on*(1.-smoothstep(rad,rad*5.,length((q-ctr)*vec2(.3,1.4))+(noise(q*4.)-.5)*.3));
  b=mix(b,vec3(.018,.014,.012),clamp(scorch*(.6+.6*noise(q*6.)),0.,.92));
  float rim=on*(1.-smoothstep(.0,.035,abs(d-rad)));
  float hole=on*(1.-smoothstep(rad-.03,rad,d));
  b=mix(b,vec3(.45,.41,.36),rim*.55); b=mix(b,vec3(.004),hole);
  b=mix(b,vec3(.03,.022,.016),dmg*.7*smoothstep(.62,.8,fbm(op.xz*.8+31.+jid)));
  float spc=spec*(1.-.65*clamp(grime*panels+scorch+hole,0.,1.));
  float sky_=.5+.5*N.y;
  vec3 c=b*(vec3(1.55,1.08,.68)*dif+mix(vec3(.16,.14,.13),vec3(.30,.42,.66),sky_)+flashLight(wp)*3.);
  float fr=pow(1.-max(dot(N,v),0.),4.);
  vec3 env=r.y>0.?skyCol(r):mix(skyCol(vec3(r.x,0.,r.z)),vec3(.09,.10,.11),smoothstep(0.,.35,-r.y));
  c=mix(c,env,clamp((.05+.55*fr)*spc,0.,.95));
  c+=vec3(1.,.82,.58)*(pow(max(dot(r,sun),0.),24.)*.35+pow(max(dot(r,sun),0.),220.)*2.2)*spc;
  c+=vec3(2.6,.7,.1)*hole*dmg*step(.92,hash(cell+44.))*(.5+.5*noise(vec2(time*14.,rh*40.)));
  gl_FragColor=vec4(fogIt(c,wp),1.); }`;
let jetCount = 0;
function jet(body, accent, belly) {
  const dmg = { value: .25 }, jid = { value: jetCount++ * 1.37 };
  const jm = (c, spec = .55, panels = 1) => mat(jetFrag, { dmg, jid, base: { value: new THREE.Vector3(...c) }, spec: { value: spec }, panels: { value: panels } }, { side: THREE.DoubleSide });
  const g = new THREE.Group(), mb = jm(body), ma = jm(accent, .6, .4), dk = jm([.035, .035, .042], .5, 0), metal = jm([.16, .13, .11], 1.4, 0),
    glass = jm([.09, .055, .015], 1.7, 0), white = jm(belly, .5, .3);
  const add = (geo, m, x = 0, y = 0, z = 0) => { geo.translate(x, y, z); const o = new THREE.Mesh(geo, m); g.add(o); return o; };
  add(loft([[9.8, .02, .02, -.05, 1], [8.8, .26, .22, -.03, 1], [7, .58, .46, 0, 1], [5, .82, .66, .04, .95], [2.6, 1.05, .76, .05, .85], [0, 1.45, .7, 0, .65], [-3, 1.6, .62, 0, .6], [-6, 1.45, .55, 0, .65], [-7.6, 1.2, .5, 0, .75]]), mb);
  add(loft([[-7.6, 1.2, .5, 0, .75], [-7.9, .9, .3, 0, .8]]), dk);
  add(loft([[6.4, .02, .02, .42, 1], [5.6, .38, .36, .52, 1], [4.3, .55, .66, .55, 1], [3, .55, .62, .55, 1], [1.6, .4, .4, .55, 1], [.2, .05, .05, .6, 1]]), glass);
  add(new THREE.TorusGeometry(.58, .045, 6, 20, Math.PI).rotateY(Math.PI / 2), dk, 4.6, .58, 0);
  add(loft([[1.8, .16, .2, .9, 1], [-2, .3, .3, .7, 1], [-6.8, .12, .14, .55, 1]], 12), mb);
  add(new THREE.CylinderGeometry(.025, .03, 1.6, 6).rotateZ(Math.PI / 2), metal, 10.4, -.05, 0);
  for (const s of [-1, 1]) {
    add(foil(3.6, 9.2, -3.9, 1.9, [0, 0, s * 6.6], .3), mb, 0, -.05, s * .9);
    add(foil(6.6, 4.2, 2.6, .4, [0, 0, s * 1.5], .1), mb, 0, .12, s * .75);
    add(foil(-5.0, 3.0, -7.9, 1.1, [0, 0, s * 3.1], .14), mb, 0, -.1, s * 1.2);
    add(foil(-2.8, 4.2, -6.7, 1.6, [0, 2.9, s * 1.25], .14), mb, 0, .42, s * 1.05);
    add(foil(-5.55, 2.25, -6.7, 1.6, [0, .85, s * .366], .17), ma, 0, 2.473, s * 1.934);
    add(foil(-3.0, 2.2, -4.0, 1.0, [0, 0, s * 1.6], .34), ma, 0, -.02, s * 5.0);
    add(loft([[2.6, .5, .42, -.55, .45], [.5, .58, .5, -.55, .5], [-3, .6, .48, -.42, .65], [-7, .56, .46, -.1, .9], [-8, .56, .52, 0, 1]], 20), mb, 0, 0, s * .98);
    add(loft([[2.62, .42, .34, -.55, .45], [2.3, .3, .24, -.55, .5]], 20), dk, 0, 0, s * .98);
    add(new THREE.CylinderGeometry(.56, .42, 1.25, 18, 1, true).rotateZ(Math.PI / 2), metal, -8.6, 0, s * .66);
    add(new THREE.CircleGeometry(.4, 18).rotateY(-Math.PI / 2), dk, -8.3, 0, s * .66);
    for (const [zz, len] of [[3.4, 3.6], [5.0, 3.0], [7.55, 3.2]]) {
      const y = zz > 7 ? -.05 : -.55;
      if (zz < 7) add(new THREE.BoxGeometry(1.6, .35, .08), mb, -2.4, -.3, s * zz);
      add(new THREE.CylinderGeometry(.13, .13, len, 10).rotateZ(Math.PI / 2), white, -3.6, y, s * zz);
      add(new THREE.ConeGeometry(.13, .5, 10).rotateZ(-Math.PI / 2), dk, -3.6 + len / 2 + .25, y, s * zz);
      for (const q of [Math.PI / 4, -Math.PI / 4]) add(new THREE.BoxGeometry(.45, .03, .72).rotateX(q), ma, -3.6 - len / 2 + .35, y, s * zz);
    }
    add(new THREE.SphereGeometry(.09, 8, 6), mat(`void main(){ gl_FragColor=vec4(${s > 0 ? '.2,2.4,.5' : '2.6,.2,.15'},1.); }`), -3.9, 0, s * 7.5);
  }
  const flames = [];
  for (const s of [-1, 1]) for (const [r, len, c] of [[.46, 6.5, [1.15, .42, .13]], [.3, 3.4, [.75, .85, 1.6]]]) {
    const geo = new THREE.CylinderGeometry(r * .15, r, len, 18, 12, true).rotateZ(Math.PI / 2).translate(-len / 2, 0, 0);
    const p = geo.attributes.position, cols = []; for (let i = 0; i < p.count; i++) cols.push(-p.getX(i) / len, 0, 0);
    geo.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3));
    const m = mat(`uniform vec3 base; void main(){ float k=clamp(col.r,0.,1.); vec3 v=normalize(cameraPosition-wp);
      float core=.25+.75*abs(dot(normalize(n),v)); float diamonds=1.+.7*pow(max(0.,sin(k*26.-1.)),6.)*(1.-k);
      gl_FragColor=vec4(base*(1.9-1.3*k)*diamonds*(.85+.3*noise(vec2(k*14.-time*60.,time*9.))),(1.-k)*(1.-k*.5)*core); }`,
      { base: { value: new THREE.Vector3(...c) } }, { transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, vertexColors: true });
    const o = new THREE.Mesh(geo, m); o.position.set(-9.1, 0, s * .66); g.add(o); flames.push(o);
  }
  g.userData.flames = flames; g.userData.dmg = dmg; scene.add(g); return g;
}
const heroJet = jet([.30, .35, .43], [.68, .045, .035], [.72, .74, .76]);
const foes = [0, 1, 2].map(() => jet([.07, .068, .078], [.95, .34, .015], [.25, .25, .26]));

// ---------- tracers, missiles, debris ----------
const beamGeo = new THREE.CylinderGeometry(.16, .16, 1, 5).rotateZ(Math.PI / 2);
const tracers = Array.from({ length: 160 }, () => { const m = new THREE.Mesh(beamGeo, new THREE.MeshBasicMaterial({ color: new THREE.Color().setRGB(3.2, 2.0, .8, THREE.LinearSRGBColorSpace), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })); m.visible = false; scene.add(m); return m; });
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
  const a = t - t0; if (a < 0 || a > 8) return;
  const move = (dr) => (1 - Math.exp(-a * dr)) / dr * .28;
  // core fireball, then two secondary cook-offs
  for (const [delay, scale, off, n] of [[0, 1, [0, 0, 0], 80], [.16, .65, [14, 6, -9], 34], [.38, .8, [24, -3, 11], 40]]) {
    const b = a - delay; if (b < 0) continue;
    const c = [p[0] + vel[0] * move(1.6) + off[0], p[1] + vel[1] * move(1.6) + off[1], p[2] + vel[2] * move(1.6) + off[2]];
    for (let i = 0; i < n; i++) {
      const u = h2(i, t0 + delay) * 2 - 1, th = h2(i, t0 + delay + 1) * 6.283, ring = Math.sqrt(1 - u * u), sp = (1 - Math.exp(-b * 4.2)) * size * scale * (.3 + 1.15 * h2(i, 5));
      const q = [c[0] + Math.cos(th) * ring * sp, c[1] + u * sp + b * b * 1.6 + b * 4, c[2] + Math.sin(th) * ring * sp];
      const hot = clamp(1 - b / (1.1 + h2(i, 8)));
      if (hot > 0) fire.add(q, size * scale * (.13 + b * .17) * (.5 + h2(i, 9)), [.5 + 1.1 * hot, .06 + .72 * hot * hot, .01 + .2 * hot * hot * hot], .42 * hot * (.6 + .4 * h2(i, 11 + Math.floor(t * 20))));
      if (i % 2 === 0 && b > .12) { const g = .035 + .08 * h2(i, 3); smoke.add(q, size * scale * (.2 + b * .17), [g + .5 * Math.exp(-b * 4), g + .16 * Math.exp(-b * 4), g], clamp((b - .1) * 2.5) * clamp(.88 - b / 7)); }
    }
    if (b < .16) fire.add(c, size * scale * (.6 + b * 7), [2.6, 1.9, 1.1], .85 * (1 - b / .16));
  }
  // spark streaks
  for (let i = 0; i < 90; i++) {
    const u = h2(i, t0 + 7) * 2 - 1, th = h2(i, t0 + 8) * 6.283, ring = Math.sqrt(1 - u * u), life = .7 + 1.6 * h2(i, 12), v = 50 + 130 * h2(i, 13);
    if (a > life) continue;
    for (let k = 0; k < 9; k++) { const s = a - k * .006; if (s < 0) break; const d = (1 - Math.exp(-s * 2)) / 2 * v;
      fire.add([p[0] + vel[0] * move(1.6) + Math.cos(th) * ring * d, p[1] + u * d - 14 * s * s, p[2] + vel[2] * move(1.6) + Math.sin(th) * ring * d], .55 - k * .045, [2.4, 1.2, .3], (1 - a / life) * (1 - k / 10)); }
  }
  // burning fragments with smoke tails
  for (let i = 0; i < 12; i++) {
    const at = (s) => [p[0] + vel[0] * .3 * Math.min(s, 2) + (h2(i, t0 + 4) - .5) * s * 85, p[1] + (h2(i, t0 + 5) - .2) * s * 62 - 14 * s * s, p[2] + vel[2] * .3 * Math.min(s, 2) + (h2(i, t0 + 6) - .5) * s * 85];
    for (let k = 0; k < 22; k++) { const s = a - k * .055; if (s < 0) break;
      if (k < 5 && a < 3.5) fire.add(at(s), 2.6 - k * .42, [1.8, .6, .08], .75 * clamp(1 - a / 3.5));
      else smoke.add(at(s), .8 + k * .28, [.08, .07, .065], .5 * (1 - k / 22) * clamp(1 - a / 6)); }
  }
}
const rings = [0, 1, 2, 3].map(() => { const k = { value: 0 }; const m = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat(`uniform float k; void main(){ float r=length(vuv*2.-1.); float a=smoothstep(.6,.95,r)*(1.-smoothstep(.95,1.,r));
  gl_FragColor=vec4(vec3(1.,.82,.6)*1.4, a*k); }`, { k }, { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide })); m.visible = false; scene.add(m); return { m, k }; });

// ---------- post: HDR target -> bloom pyramid -> grade ----------
const rt = (w, h, samples = 0) => new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, samples, depthBuffer: samples > 0 });
const main = rt(W, H, 4), levels = [2, 4, 8, 16, 32].map(k => [rt(W / k | 0, H / k | 0), rt(W / k | 0, H / k | 0)]);
const qcam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)), qs = new THREE.Scene(); quad.frustumCulled = false; qs.add(quad);
const pm = (frag, u) => new THREE.ShaderMaterial({ uniforms: u, depthTest: false, depthWrite: false, vertexShader: 'varying vec2 u; void main(){ u=uv; gl_Position=vec4(position.xy,0.,1.); }', fragmentShader: 'varying vec2 u; ' + frag });
const down = pm(`uniform sampler2D a; uniform vec2 px; uniform float thr;
  vec3 s(vec2 o){ vec3 c=texture2D(a,u+o*px).rgb; float l=max(c.r,max(c.g,c.b)); return c*max(l-thr,0.)/max(l,1e-4); }
  void main(){ gl_FragColor=vec4((s(vec2(-1,-1))+s(vec2(1,-1))+s(vec2(-1,1))+s(vec2(1,1)))*.25,1.); }`, { a: { value: null }, px: { value: new THREE.Vector2() }, thr: { value: 0 } });
const blur = pm(`uniform sampler2D a; uniform vec2 px;
  void main(){ vec3 c=texture2D(a,u).rgb*.227; c+=(texture2D(a,u+px*1.385).rgb+texture2D(a,u-px*1.385).rgb)*.316; c+=(texture2D(a,u+px*3.23).rgb+texture2D(a,u-px*3.23).rgb)*.070; gl_FragColor=vec4(c,1.); }`, { a: { value: null }, px: { value: new THREE.Vector2() } });
const comp = pm(`uniform sampler2D a,b0,b1,b2,b3,b4; uniform float time; uniform vec3 sunS; uniform float kick; uniform float punch;
  void main(){ vec2 d=u-.5; vec2 ca=d*(dot(d,d)*.004+kick*.006);
    vec3 c=vec3(texture2D(a,u-ca).r,texture2D(a,u).g,texture2D(a,u+ca).b);
    vec3 bl=texture2D(b0,u).rgb*.30+texture2D(b1,u).rgb*.28+texture2D(b2,u).rgb*.24+texture2D(b3,u).rgb*.22+texture2D(b4,u).rgb*.20;
    c+=min(bl,vec3(1.1))*(.5+.25*min(kick,1.)); c*=1.+.35*punch;
    vec3 st=vec3(0); for(int i=1;i<=6;i++){ float o=float(i)*.022; st+=(texture2D(b2,u+vec2(o,0)).rgb+texture2D(b2,u-vec2(o,0)).rgb)*(1.-float(i)/7.); } c+=st*vec3(.25,.4,.8)*.07;
    c=mix(c,(c*(2.51*c+.03))/(c*(2.43*c+.59)+.14)*1.12,.62);
    float l=dot(c,vec3(.299,.587,.114));
    c=mix(vec3(l),c,1.1); c+=mix(vec3(-.012,.006,.03),vec3(.03,.008,-.022),smoothstep(.15,.75,l));
    c=pow(clamp(c,0.,1.),vec3(.88)); c=mix(c,c*c*(3.-2.*c),.18);
    c*=1.-.55*smoothstep(.25,.85,dot(d,d)*1.7);
    c+=(fract(sin(dot(u*vec2(1921.,1083.)+fract(time)*91.,vec2(12.9898,78.233)))*43758.5453)-.5)*.018;
    gl_FragColor=vec4(c,1.); }`, { a: { value: null }, b0: { value: null }, b1: { value: null }, b2: { value: null }, b3: { value: null }, b4: { value: null }, time: uni.time, sunS: { value: new THREE.Vector3() }, kick: { value: 0 }, punch: { value: 0 } });
function pass(m, target) { quad.material = m; renderer.setRenderTarget(target); renderer.render(qs, qcam); }
function post() {
  let src = main.texture, sw = W, sh = H;
  levels.forEach(([x, y], i) => {
    down.uniforms.a.value = src; down.uniforms.px.value.set(.5 / sw, .5 / sh); down.uniforms.thr.value = i === 0 ? .92 : 0; pass(down, x);
    blur.uniforms.a.value = x.texture; blur.uniforms.px.value.set(1 / x.width, 0); pass(blur, y);
    blur.uniforms.a.value = y.texture; blur.uniforms.px.value.set(0, 1 / x.height); pass(blur, x);
    src = x.texture; sw = x.width; sh = x.height;
    comp.uniforms['b' + i].value = x.texture;
  });
  comp.uniforms.a.value = main.texture; pass(comp, null);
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
    for (let k = 1; k < 110; k++) {
      const s = Math.floor(t * 100) / 100 - k / 100, a = F.attitude(fn, s, roll), b = basis(a), age = t - s;
      for (const side of [-1, 1]) {
        smoke.add(local(b, a.pos, -5.5, 0, side * 7.4), .3 + age * 1.1, [.95, .93, .92], .17 * (1 - age / 1.1));
        if (k < 7) fire.add(local(b, a.pos, -9.5, 0, side * .6), .6 + age * 2, [.9, .4, .2], .045 * (1 - age / .08));
      }
    }
  }
  // damage accumulates on the hero; bandits take hits from the hero's guns
  heroJet.userData.dmg.value = .22 + F.HITS.reduce((a, h) => a + .15 * smooth(h, h + .15, t), 0);
  foes[1].userData.dmg.value = .3 + .6 * smooth(46.9, 48.2, t);
  for (const h of F.HITS) { const a = t - h; if (a < 0 || a > .7) continue;
    const o = [-3 + 5 * h2(h, 1), .4, (h2(h, 2) - .5) * 8], p0 = local(hb, ha.pos, ...o);
    if (a < .1) fire.add(p0, 3.5, [3, 2, 1], 1 - a / .1);
    for (let i = 0; i < 40; i++) for (let k = 0; k < 4; k++) { const s = a - k * .012; if (s < 0) break;
      fire.add(local(hb, ha.pos, o[0] - s * (30 + 60 * h2(i, h)), o[1] + (h2(i, h + 1) - .3) * s * 34 - 8 * s * s, o[2] + (h2(i, h + 2) - .5) * s * 34), .3 - k * .05, [2.6, 1.4, .4], 1 - a / .7); } }
  if (t > 27.1) for (let k = 1; k < 60; k++) { const s = Math.floor(t * 50) / 50 - k / 50, age = t - s; if (s < 27.1) break;
    const a = F.attitude(F.hero, s, F.heroRoll), g = .13 + .06 * h2(k, 2);
    smoke.add(local(basis(a), a.pos, -5, -.2, 2.6), .45 + age * 2.4, [g, g, g], (t > 42.6 ? .42 : .25) * (1 - age / 1.2)); }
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
  for (const [i, a, b] of F.GUNS) {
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
    if (on) { const p = missilePos(m, t), q = missilePos(m, t + .02); missiles[i].position.copy(V(p)); missiles[i].quaternion.setFromUnitVectors(new THREE.Vector3(1, 0, 0), V(q).sub(V(p)).normalize()); fire.add(p, 3.4, [4, 2.2, .9], .95); }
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
      if (j === 0) fire.add(q, 3.6, [4.5, 3.2, 1.8], clamp(1 - age / 2.2));
      else { fire.add(q, 1.5, [1, .5, .15], .5 * clamp(1 - age / 2.2)); smoke.add(q, 1 + j * .35, [.9, .86, .84], .25); } }
  }
  // explosions
  const booms = [[21.3, missilePos(MISSILES[0], 21.3), 13, 0], ...F.DEATHS.map((d, i) => [d, F.bandit(i, d), 24, i === 0 ? .25 : 1])];
  let di = 0;
  for (const [t0, p, size, keep] of booms) {
    const v = F.attitude(F.hero, t0).fwd.map(x => x / .16 * keep);
    explosion(t, t0, p, size, v);
    const a = t - t0;
    if (a >= 0 && a < 1.2) uni.flash.value.set(p[0], p[1], p[2], 3.2 * Math.exp(-a * 2.6));
    if (size > 20) for (let i = 0; i < 30; i++, di++) { const m = debris[di]; m.visible = a >= 0 && a < 5; if (!m.visible) continue;
      const d = (1 - Math.exp(-a * .9)) / .9 * .55;
      m.position.set(p[0] + v[0] * d + (h2(i, t0) - .5) * a * 70, p[1] + v[1] * d + (h2(i, t0 + 1) - .35) * a * 55 - 9 * a * a, p[2] + v[2] * d + (h2(i, t0 + 2) - .5) * a * 70);
      m.rotation.set(a * 9 * h2(i, 2), a * 7 * h2(i, 3), i);
      if (i < 6) for (let k = 0; k < 9; k++) smoke.add([m.position.x - v[0] * .004 * k, m.position.y + k * 2.2, m.position.z], 1.5 + k * .6, [.1, .09, .09], .5 * (1 - k / 9) * (1 - a / 5));
    }
  }
  booms.forEach(([t0, p, size], i) => { const a = t - t0, on = a >= 0 && a < .75; const { m, k } = rings[i]; m.visible = on;
    if (on) { m.position.set(p[0], p[1], p[2]); m.lookAt(camera.position); m.scale.setScalar(size * (.5 + 5 * (1 - Math.exp(-a * 3)))); k.value = .22 * (1 - a / .75) ** 2; } });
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
  let shake = .06, blast = 0, punch = 0;
  booms.forEach(([t0, , size], i) => { const a = t - t0 - .07; if (a > 0) { const big = i === 0 ? .6 : 1; blast += big * Math.exp(-a * 2.1); punch += big * Math.exp(-a * 9); shake += 2.6 * big * Math.exp(-a * 2.1); }
    for (const d of [.16, .38]) { const b = t - t0 - d - .07; if (b > 0) blast += .35 * Math.exp(-b * 6); } });
  for (const h of F.HITS) if (t > h) blast += .45 * Math.exp(-(t - h) * 6);
  shake += .25 * (cam.y < 40 ? 1 : 0) + .2 * narrow;
  cam.x += Math.sin(t * 53) * shake * .3; cam.y += Math.sin(t * 41 + 1) * shake * .4; cam.z += Math.sin(t * 47 + 2) * shake * .3;
  // never let the lens pass through an airframe
  for (const j of [heroJet, ...foes]) if (j.visible) { const d = j.position.distanceTo(cam); if (d < 24) cam.y += (24 - d) ** 1.5 / Math.sqrt(24); }
  camera.position.copy(cam); camera.up.set(0, 1, 0); camera.fov = fov; camera.updateProjectionMatrix(); camera.lookAt(look);
  camera.rotateZ(-.22 * Math.atan(ha.fwd[2] * 0) + clamp(F.attitude(F.hero, t).bank, -.8, .8) * .22);
  const jit = (f, ph) => Math.sin(t * f + ph) * .6 + Math.sin(t * f * 1.73 + ph * 2.1) * .4;
  camera.rotateZ(jit(71, 1) * blast * .035); camera.rotateX(jit(83, 2) * blast * .022); camera.rotateY(jit(64, 3) * blast * .022);
  camera.position.x += jit(95, 4) * blast * 1.6; camera.position.y += jit(103, 5) * blast * 1.6;
  comp.uniforms.kick.value = blast; comp.uniforms.punch.value = punch;
  sky.position.copy(cam); sea.position.set(cam.x, 0, cam.z);
  smoke.flush(cam); fire.flush(cam);
  for (const c of forest) { const dx = c.x - cam.x, close = dx > -130 && dx < 230; c.near.forEach(m => m.visible = close); c.far.visible = !close && Math.abs(dx) < 2400; }
  renderer.setRenderTarget(main); renderer.render(scene, camera); post();
}
window.renderFrame = (t) => { frame(t); return document.getElementById('c').toDataURL('image/jpeg', .94); };
window.ready = true;
