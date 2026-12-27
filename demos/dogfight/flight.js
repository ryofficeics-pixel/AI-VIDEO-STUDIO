// Deterministic choreography: every value is a pure function of time.
export const DUR = 60;
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const bump = (t, a, b, c, d) => smooth(a, b, t) * (1 - smooth(c, d, t));

// monotone-friendly cubic Hermite over [t, v...] keys
export function spline(keys, t) {
  const n = keys.length;
  let i = 0; while (i < n - 2 && t > keys[i + 1][0]) i++;
  const a = keys[i], b = keys[i + 1], h = b[0] - a[0], u = clamp((t - a[0]) / h);
  const p = keys[Math.max(i - 1, 0)], q = keys[Math.min(i + 2, n - 1)];
  return a.slice(1).map((_, k) => {
    const j = k + 1;
    const m0 = (b[j] - p[j]) / (b[0] - p[0]) * h, m1 = (q[j] - a[j]) / (q[0] - a[0]) * h;
    const u2 = u * u, u3 = u2 * u;
    return (2 * u3 - 3 * u2 + 1) * a[j] + (u3 - 2 * u2 + u) * m0 + (-2 * u3 + 3 * u2) * b[j] + (u3 - u2) * m1;
  });
}

// [t, x (distance), y (altitude)]
const PATH = [[-6,-1320,930],[0,0,900],[6,1320,840],[10,2200,620],[14,3080,120],[17,3740,24],[21,4620,26],[25,5500,75],
  [30,6600,62],[35,7700,48],[40,8800,70],[44,9680,150],[48,10500,250],[52,11300,330],[55,11820,640],[57,12180,1040],[60,12800,1380],[66,14100,1650]];

export const centre = x => 130 * Math.sin((x - 6500) * 2 * Math.PI / 1500) * bump(x, 6200, 7000, 9200, 10000)
  + 90 * Math.sin(x * 2 * Math.PI / 3100) * bump(x, 3600, 4600, 11200, 12000);

export function pathAt(s) {
  const [x, y] = spline(PATH, s);
  const open = 1 - bump(s, 27, 31, 42, 46);
  return [x, y, centre(x) + open * (28 * Math.sin(s * 0.9) + 14 * Math.sin(s * 2.1 + 1))];
}

// hero slows twice so that a pursuer overshoots
const heroS = t => t - 1.25 * bump(t, 45, 47.6, 50, 52.5) - 1.7 * bump(t, 52, 54.5, 60, 66);
export function hero(t) {
  const p = pathAt(heroS(t));
  p[1] += 55 * bump(t, 45.5, 47, 48, 50) + 40 * bump(t, 53, 55, 56.5, 59);
  p[2] += 30 * bump(t, 53, 55, 56.5, 59) + 8 * Math.sin(t * 1.7) * bump(t, 18, 19, 22, 23);
  return p;
}

export const DEATHS = [37.2, 49.6, 56.4];
const DELAY = [0.55, 0.85, 1.2];
export function bandit(i, t) {
  const p = pathAt(t - DELAY[i]);
  const spread = 1 - 0.75 * bump(t, 27, 31, 42, 46);
  p[0] -= 0;
  p[1] += [14, -4, 26][i] * spread + 5 * Math.sin(t * 1.3 + i * 2) + 420 * (1 - smooth(1, 9, t));
  p[2] += [-26, 30, 4][i] * spread + 7 * Math.sin(t * 1.1 + i * 4) + [-140, 160, 40][i] * (1 - smooth(2, 9, t));
  if (i === 0) { const k = smooth(35.6, DEATHS[0], t); p[2] += 100 * k * k; p[1] -= 12 * k; }
  return p;
}

// attitude from finite differences: forward, up (banked into the turn, plus scripted rolls)
const rolls = [[0, 0], [1, 0], [2, 0]];
export function attitude(fn, t, rollFn) {
  const e = 0.08, a = fn(t - e), b = fn(t), c = fn(t + e);
  const f = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
  const lat = (c[2] - 2 * b[2] + a[2]) / (e * e);
  return { pos: b, fwd: f, bank: clamp(Math.atan(lat / 45), -1.35, 1.35) + (rollFn ? rollFn(t) : 0) };
}
export const heroRoll = t => 2 * Math.PI * (smooth(7.6, 9.2, t) + smooth(21.2, 22.8, t) + smooth(50.4, 51.8, t) + smooth(57.3, 59.6, t));

// camera: [t, ahead, right, up, fov, lookAhead]
const CAM = [[-4,70,40,30,50,0],[0,55,34,22,48,0],[4,34,20,7,46,-6],[8,-24,10,6,56,20],[12,-30,-14,9,62,30],[15,-2,28,1,55,0],
  [18,34,13,1,50,-20],[21,30,-18,6,55,-30],[24.5,-27,-8,7,62,40],[29,-32,4,9,66,60],[33,-22,13,5,68,40],[35.5,30,-4,9,55,-60],
  [38,34,-10,12,55,-60],[41,-24,-6,7,68,40],[44,6,-27,3,55,0],[47,-34,13,12,60,40],[49,-52,16,15,58,90],[51.5,-20,-12,5,62,20],
  [54,-30,-24,-8,62,30],[55,-22,6,24,58,10],[56,28,22,7,55,-40],[57.5,-20,14,2,55,20],[60,-75,26,14,46,120],[66,-90,30,16,44,150]];
export const camKey = t => spline(CAM, t);
// extra look-at weight toward a bandit around each kill: [bandit, weight]
export const focus = t => [[0, 0.75 * bump(t, 34.6, 36, 38.2, 39.6)], [1, 0.7 * bump(t, 48.2, 49.1, 50, 50.8)], [2, 0.75 * bump(t, 54.8, 55.8, 57, 58)]];

// events shared by picture and sound: [shooter (-1 = hero), start, end]
export const GUNS = [[0, 11.5, 13], [2, 15.8, 17.6], [0, 26, 27.6], [2, 32, 33.6], [1, 41.5, 43.2], [-1, 46.6, 48], [2, 52, 53.2]];
export const HITS = [16.9, 27.1, 33.1, 42.6, 52.8]; // rounds that strike the hero
export const LAUNCHES = [[18.4, 21.3], [48.3, DEATHS[1]], [55.0, DEATHS[2]]];
export const FLARES = 19.4;
