// Voice pipeline: story lines → emotion segments → (cached) TTS per segment → trim → loudness-normalise → gain → assemble per line.
// Engines: chatterbox (primary, MIT, ./.venv-chatterbox) | kokoro (fallback, always available). No network at synthesis time after first model download.
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, writeFileSync, copyFileSync } from 'node:fs';
import { join, resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseLine, segmentKey } from './markup.js';
import { cleanText } from '../story/captions.js';
const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const venvPy = (v) => ['bin/python', 'Scripts/python.exe'].map((p) => join(ROOT, v, p)).find(existsSync);
const run = (cmd, args, opt = {}) => { const r = spawnSync(cmd, args, { encoding: 'utf8', maxBuffer: 1 << 28, ...opt }); if (r.status !== 0) throw new Error(`${cmd} failed: ${(r.stderr || r.stdout || '').slice(-1200)}`); return r; };
const mk = (p) => mkdirSync(p, { recursive: true });
export const loadConfig = () => JSON.parse(readFileSync(join(ROOT, 'config/voice.json'), 'utf8'));

export function pickEngine(cfg, want) {
  const e = want || cfg.engine;
  if (e === 'kokoro') return 'kokoro';
  if (e === 'chatterbox') { if (!venvPy('.venv-chatterbox')) throw new Error('chatterbox requested but .venv-chatterbox missing — see docs/SETUP.md'); return 'chatterbox'; }
  return venvPy('.venv-chatterbox') ? 'chatterbox' : 'kokoro'; // auto
}
const probe = (f) => +run('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', f]).stdout.trim();

// opts: { engine, only:[lineIds] (regenerate just these), force }
export function voiceLines(dir, story, opts = {}) {
  if (opts.engine === 'stub') { // visual preview only: timing from text estimates, no audio
    mk(join(dir, 'build')); const timing = Object.fromEntries(story.lines.map((l) => [l.id, { start: l.t, duration: l.dur ?? Math.max(1, cleanText(l.text).split(' ').length / 2.6), file: null, who: l.who, text: cleanText(l.text) }]));
    writeFileSync(join(dir, 'build/timing.json'), JSON.stringify(timing, null, 1)); return { timing, engine: 'stub', generated: 0 };
  }
  const cfg = loadConfig(), engine = pickEngine(cfg, opts.engine), out = join(dir, 'build/tts'), cache = join(ROOT, 'build-cache/voice', engine);
  mk(out); mk(cache);
  const todo = []; const plan = story.lines.map((l) => {
    const who = cfg.voices[l.who] || {}, vid = engine === 'chatterbox' ? `${cfg.engines.chatterbox.seed}:${l.who}` : `${who.kokoro || cfg.engines.kokoro.voice}:${who.pitch || 0}`;
    const segs = parseLine(l, cfg).map((s) => ({ ...s, key: segmentKey(s, engine, vid), who: l.who }));
    for (const s of segs) if ((opts.force || (opts.only && opts.only.includes(l.id))) ? !todo.some((t) => t.key === s.key) : !existsSync(join(cache, s.key + '.wav')) && !todo.some((t) => t.key === s.key)) todo.push(s);
    return { line: l, segs };
  });
  if (opts.force || opts.only) for (const t of todo) { try { require_unlink(join(cache, t.key + '.wav')); } catch {} }
  if (todo.length) synth(engine, cfg, todo, cache);
  const man = {}, timing = {}, post = cfg.post;
  for (const { line, segs } of plan) {
    const parts = segs.map((s, i) => condition(join(cache, s.key + '.wav'), s, engine === 'chatterbox' ? post : { ...post, pitchSt: null }, join(cache, s.key + '.n.wav')));
    const file = join(out, line.id + '.wav'); assemble(segs, parts, file, post);
    const dur = probe(file); man[line.id] = { file, duration: dur, text: line.text, segments: segs.map((s) => ({ key: s.key, emotion: s.emotion, intensity: s.intensity })) };
    timing[line.id] = { start: line.t, duration: dur, file, who: line.who, text: line.text.replace(/\[[^\]]*\]/g, '').replace(/\*/g, '').replace(/\s+/g, ' ').trim() };
    line.dur = +dur.toFixed(2);
  }
  writeFileSync(join(out, 'tts_manifest.json'), JSON.stringify({ engine, lines: man }, null, 1));
  writeFileSync(join(dir, 'build/timing.json'), JSON.stringify(timing, null, 1));
  return { timing, engine, generated: todo.length };
}
import { unlinkSync } from 'node:fs'; const require_unlink = unlinkSync;

function synth(engine, cfg, todo, cache) {
  const job = join(cache, '_job.json');
  if (engine === 'chatterbox') {
    const c = cfg.engines.chatterbox, ref = join(ROOT, c.reference);
    writeFileSync(job, JSON.stringify({ reference: existsSync(ref) ? ref : null, seed: c.seed, segments: todo.map((s) => ({ key: s.key, text: s.text, exaggeration: s.params.exaggeration, cfg: s.params.cfg, temperature: s.params.temperature })) }));
    run(venvPy('.venv-chatterbox'), [join(ROOT, 'tools/tts_chatterbox.py'), job, cache], { stdio: ['ignore', 'inherit', 'inherit'] });
  } else {
    const py = venvPy('.venv') || 'python3';
    writeFileSync(job, JSON.stringify({ lines: todo.map((s) => ({ id: s.key, text: s.text, voice: (cfg.voices[s.who] || {}).kokoro || cfg.engines.kokoro.voice, speed: s.params.kSpeed, pitch: s.params.kPitch + ((cfg.voices[s.who] || {}).pitch || 0) })) }));
    run(py, [join(ROOT, 'tools/tts.py'), job, cache]);
  }
}
// trim silence → loudness-normalise → emotion gain
function condition(src, seg, post, dst) {
  const st = post.pitchSt && post.pitchSt[seg.who] || 0, f = 2 ** (st / 12);  // static pitch shift (semitones) per voice: lowers Chatterbox's raised pitch
  const af = [st ? `asetrate=24000*${f.toFixed(5)},aresample=24000,atempo=${(1 / f).toFixed(5)}` : 'anull', `silenceremove=start_periods=1:start_threshold=${post.trimSilenceDb}dB`, 'areverse', `silenceremove=start_periods=1:start_threshold=${post.trimSilenceDb}dB`, 'areverse', `loudnorm=I=${post.targetLufs}:TP=-2:LRA=9`, `volume=${seg.params.gainDb}dB`, 'aresample=44100', 'aformat=channel_layouts=mono'].join(',');
  run('ffmpeg', ['-y', '-v', 'error', '-i', src, '-af', af, dst]); return dst;
}
function assemble(segs, parts, dst, post) {
  const inputs = [], f = []; let n = 0;
  segs.forEach((s, i) => {
    const gap = (i === 0 ? s.pauseBefore : s.pauseBefore + 0.1) + 0; // natural breath between segments
    if (gap > 0) { inputs.push('-f', 'lavfi', '-t', gap.toFixed(3), '-i', 'anullsrc=r=44100:cl=mono'); f.push(`[${n++}:a]`); }
    inputs.push('-i', parts[i]); f.push(`[${n++}:a]`);
  });
  const tail = segs[segs.length - 1].pauseAfter; if (tail > 0) { inputs.push('-f', 'lavfi', '-t', tail.toFixed(3), '-i', 'anullsrc=r=44100:cl=mono'); f.push(`[${n++}:a]`); }
  const pad = post.padMs / 1000;
  run('ffmpeg', ['-y', '-v', 'error', ...inputs, '-filter_complex', `${f.join('')}concat=n=${n}:v=0:a=1,apad=pad_dur=${pad},afade=t=in:d=0.01[a]`, '-map', '[a]', dst]);
}
