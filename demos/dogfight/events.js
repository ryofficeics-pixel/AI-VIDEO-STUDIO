// Writes the choreography the sound track needs (distances from the camera, event times).
import { writeFileSync, mkdirSync } from 'node:fs';
import * as F from './flight.js';
const tracks = [[], [], [], []], cam = [];
for (let i = 0; i < 3600; i++) {
  const t = i / 60, h = F.hero(t), [ahead, right, up] = F.camKey(t), f = F.attitude(F.hero, t).fwd;
  const l = Math.hypot(f[0], f[2]) || 1, fx = f[0] / l, fz = f[2] / l;
  const c = [h[0] + fx * ahead - fz * right, h[1] + up, h[2] + fz * ahead + fx * right];
  [h, ...[0, 1, 2].map(k => F.bandit(k, t))].forEach((p, n) => tracks[n].push([Math.hypot(p[0] - c[0], p[1] - c[1], p[2] - c[2]), (p[2] - c[2]) * fx - (p[0] - c[0]) * fz]));
  cam.push(c[1]);
}
mkdirSync(new URL('./build', import.meta.url), { recursive: true });
writeFileSync(new URL('./build/events.json', import.meta.url), JSON.stringify({ tracks, cam, guns: F.GUNS, hits: F.HITS, launches: F.LAUNCHES, flares: F.FLARES, deaths: F.DEATHS }));
