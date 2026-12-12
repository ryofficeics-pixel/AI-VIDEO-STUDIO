// Episode production helpers: voices (Kokoro), audio mix (ffmpeg), mux. Spawns with arg arrays.
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, writeFileSync, readFileSync } from 'node:fs';
import { join, resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const PY = existsSync(join(ROOT, '.venv/bin/python')) ? join(ROOT, '.venv/bin/python') : 'python3';
const run = (cmd, args) => { const r = spawnSync(cmd, args, { encoding: 'utf8', maxBuffer: 1 << 28 }); if (r.status !== 0) throw new Error(`${cmd} failed: ${(r.stderr || r.stdout || '').slice(-1500)}`); return r; };
const SPEED = { narrator: 1.05, pip: 1.0 };

export function voices(dir, story) {
  const out = join(dir, 'build/tts'); mkdirs(out);
  const spec = { lines: story.lines.map((l) => ({ id: l.id, text: l.text, voice: story.voices[l.who], speed: l.speed || SPEED[l.who] || 1, pitch: l.pitch || 0 })) };
  writeFileSync(join(out, 'script.json'), JSON.stringify(spec, null, 1));
  run(PY, [join(ROOT, 'tools/tts.py'), join(out, 'script.json'), out]);
  const man = JSON.parse(readFileSync(join(out, 'tts_manifest.json'), 'utf8'));
  const timing = Object.fromEntries(story.lines.map((l) => [l.id, { start: l.t, duration: man[l.id].duration, file: man[l.id].file, who: l.who, text: l.text }]));
  for (const l of story.lines) l.dur = +man[l.id].duration.toFixed(2); // measured duration committed with the story (validator fallback without build/)
  writeFileSync(join(dir, 'story.json'), JSON.stringify(story, null, 1) + '\n');
  writeFileSync(join(dir, 'build/timing.json'), JSON.stringify(timing, null, 1));
  return timing;
}
const mkdirs = (p) => mkdirSync(p, { recursive: true });

export function mix(dir, story, timing) {
  const b = join(dir, 'build'); const sfx = join(b, 'sfx'); const D = story.duration;
  if (!existsSync(join(sfx, 'whoosh.wav'))) run(PY, [join(ROOT, 'tools/synth.py'), 'sfx', sfx]);
  const m = story.music || {}; const music = join(b, 'music.wav');
  run(PY, [join(ROOT, 'tools/synth.py'), 'music', music, String(D + 1), m.mood || 'cinematic', String(m.bpm || 96), String(m.seed || 1)]);
  const inputs = ['-i', music], f = [], vo = [], fx = []; let k = 1;
  const fmt = 'aresample=48000,aformat=channel_layouts=stereo';
  for (const l of story.lines) { const t = timing[l.id]; inputs.push('-i', t.file); const ms = Math.round(l.t * 1000); f.push(`[${k}:a]${fmt},adelay=${ms}|${ms},volume=${l.who === 'narrator' ? 1.25 : 1.15}[v${k}]`); vo.push(`[v${k}]`); k++; }
  const G = { whoosh: 0.4, tick: 0.3, pop: 0.35, impact: 0.8, shimmer: 0.35 };
  for (const c of story.cues) { inputs.push('-i', join(sfx, c.type + '.wav')); const ms = Math.round(c.t * 1000); f.push(`[${k}:a]${fmt},volume=${(G[c.type] || 0.3) * (c.gain ?? 1)},adelay=${ms}|${ms}[x${k}]`); fx.push(`[x${k}]`); k++; }
  f.push(`${vo.join('')}amix=inputs=${vo.length}:normalize=0:duration=longest[vo]`, '[vo]asplit[voa][vob]', `[0:a]${fmt},volume=0.5,afade=t=in:d=0.5[m]`,
    '[m][voa]sidechaincompress=threshold=0.02:ratio=8:attack=10:release=400[md]', `${fx.join('')}amix=inputs=${fx.length}:normalize=0:duration=longest[fx]`,
    `[vob][md][fx]amix=inputs=3:normalize=0:duration=longest,loudnorm=I=-16:TP=-1.5:LRA=11,apad=whole_dur=${D},atrim=0:${D},afade=t=out:st=${D - 1.5}:d=1.5[a]`);
  const out = join(b, 'audio.wav');
  run('ffmpeg', ['-y', '-v', 'error', ...inputs, '-filter_complex', f.join(';'), '-map', '[a]', '-ar', '48000', out]);
  return out;
}
export function mux(video, audio, out) { run('ffmpeg', ['-y', '-v', 'error', '-i', video, '-i', audio, '-c:v', 'copy', '-c:a', 'aac', '-b:a', '192k', '-map', '0:v', '-map', '1:a', out]); return out; }
export function render(dir) { const r = spawnSync('npx', ['givemotion', 'render', join(dir, 'episode.html'), '-o', join(dir, 'build/video_silent.mp4'), '--muted'], { encoding: 'utf8', cwd: ROOT, maxBuffer: 1 << 28 }); if (r.status !== 0) throw new Error(r.stderr || r.stdout); return join(dir, 'build/video_silent.mp4'); }
