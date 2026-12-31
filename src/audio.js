import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, writeFileSync, readFileSync } from 'node:fs';
import { join, resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const PY = existsSync(join(ROOT, '.venv/bin/python')) ? join(ROOT, '.venv/bin/python') : existsSync(join(ROOT, '.venv/Scripts/python.exe')) ? join(ROOT, '.venv/Scripts/python.exe') : 'python3';
const run = (cmd, args, o = {}) => { const r = spawnSync(cmd, args, { encoding: 'utf8', maxBuffer: 1 << 28, ...o }); if (r.status !== 0) throw new Error(`${cmd} failed: ${(r.stderr || r.stdout || '').slice(-1500)}`); return r; };

export function voice(proj, sb) {
  const out = join(proj, 'build/tts'); mkdirSync(out, { recursive: true });
  const spec = { voice: sb.direction.voice || 'af_heart', speed: sb.direction.speed || 1.0, lines: sb.scenes.filter((s) => s.narration).map((s) => ({ id: s.id, text: s.narration })) };
  writeFileSync(join(out, 'script.json'), JSON.stringify(spec, null, 1));
  run(PY, [join(ROOT, 'tools/tts.py'), join(out, 'script.json'), out]);
  return JSON.parse(readFileSync(join(out, 'tts_manifest.json'), 'utf8'));
}

export function mix(proj, sb, timing, cues, tts) {
  const b = join(proj, 'build'); const total = timing.total;
  const sfxDir = join(b, 'sfx'); if (!existsSync(join(sfxDir, 'whoosh.wav'))) run(PY, [join(ROOT, 'tools/synth.py'), 'sfx', sfxDir]);
  const m = sb.direction.music || {}; const music = join(b, 'music.wav');
  run(PY, [join(ROOT, 'tools/synth.py'), 'music', music, String(total + 1), m.mood || 'uplift', String(m.bpm || 100), String(m.seed || 1)]);
  const inputs = ['-i', music]; const f = []; const nl = []; const sl = []; let k = 1;
  const fmt = 'aresample=48000,aformat=channel_layouts=stereo';
  for (const s of timing.scenes) { const n = tts[s.id]; if (!n) continue; inputs.push('-i', n.file); const ms = Math.round((s.start + s.offset) * 1000); f.push(`[${k}:a]${fmt},adelay=${ms}|${ms}[n${k}]`); nl.push(`[n${k}]`); k++; }
  const gains = { whoosh: 0.35, tick: 0.3, pop: 0.3, impact: 0.55, shimmer: 0.3 };
  for (const c of cues) { inputs.push('-i', join(sfxDir, c.type + '.wav')); const ms = Math.max(0, Math.round(c.t * 1000)); f.push(`[${k}:a]${fmt},volume=${(gains[c.type] || 0.3) * (c.gain || 1)},adelay=${ms}|${ms}[x${k}]`); sl.push(`[x${k}]`); k++; }
  f.push(`[0:a]${fmt},volume=0.55[mus]`);
  if (nl.length) f.push(`${nl.join('')}amix=inputs=${nl.length}:normalize=0:duration=longest[nsum]`, `[nsum]asplit=2[nA][nB]`, `[mus][nA]sidechaincompress=threshold=0.02:ratio=10:attack=15:release=450[mduck]`);
  f.push(`${sl.join('')}amix=inputs=${sl.length}:normalize=0:duration=longest[sfx]`);
  f.push(`${nl.length ? '[nB][mduck]' : '[mus]'}[sfx]amix=inputs=${nl.length ? 3 : 2}:normalize=0:duration=longest,loudnorm=I=-16:TP=-1.5:LRA=11,apad=whole_dur=${total},atrim=0:${total},afade=t=out:st=${Math.max(0, total - 1.2)}:d=1.2[aout]`);
  const out = join(b, 'audio.wav');
  run('ffmpeg', ['-y', '-v', 'error', ...inputs, '-filter_complex', f.join(';'), '-map', '[aout]', '-ar', '48000', '-ac', '2', out]);
  return out;
}
