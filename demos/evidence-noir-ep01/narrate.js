// Builds the narration track: one clip per on-screen line, placed on its shot. Run before `studio build --no-voice`.
// Usage: narrate.js [demo-dir]  (default: this episode; the teaser passes its own dir)
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';


const SELF = dirname(fileURLToPath(import.meta.url)); const ROOT = resolve(SELF, '../..');
const HERE = process.argv[2] ? resolve(process.argv[2]) : SELF;
const { SHOTS, timed } = await import(join(HERE, 'scenes/shots.js'));
const LEAD = 0.45; // the pipeline places a scene's narration at this offset
const clips = join(HERE, 'build/vo/clips'); const venv = join(ROOT, '.venv/bin/python');
const run = (c, a) => { const r = spawnSync(c, a, { stdio: 'inherit' }); if (r.status !== 0) throw new Error(`${c} failed`); };
run(existsSync(venv) ? venv : 'python3', [join(ROOT, 'tools/tts_id.py'), join(HERE, 'vo.json'), clips, 'M2']);
const dur = JSON.parse(readFileSync(join(clips, 'durations.json'), 'utf8'));

const inputs = []; const f = []; let end = 0;
timed(SHOTS).forEach((s, i) => dur[i].forEach((d, k) => {
  const at = s.item === 'newmsg' && k === 1 ? s.start + s.msgAt : s.start + 0.25 + k * s.lineDur; // second line = new message
  if (at < end || at + d > s.start + s.dur) throw new Error(`narration ${i}_${k} does not fit its shot`);
  end = at + d; const n = inputs.length / 2; const ms = Math.round((at - LEAD) * 1000);
  inputs.push('-i', join(clips, `${i}_${k}.wav`)); f.push(`[${n}:a]adelay=${Math.max(0, ms)}[a${n}]`);
}));
const n = inputs.length / 2; const file = join(HERE, 'build/vo/narration.wav');
f.push(`${Array.from({ length: n }, (_, i) => `[a${i}]`).join('')}amix=inputs=${n}:normalize=0[out]`);
run('ffmpeg', ['-y', '-v', 'error', ...inputs, '-filter_complex', f.join(';'), '-map', '[out]', file]);
mkdirSync(join(HERE, 'build/tts'), { recursive: true });
writeFileSync(join(HERE, 'build/tts/tts_manifest.json'), JSON.stringify({ s1: { file, duration: +(end - LEAD).toFixed(2), text: '' } }));
