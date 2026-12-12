#!/usr/bin/env node
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, writeFileSync, copyFileSync } from 'node:fs';
import { join, resolve, dirname, basename } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { validate } from './storyboard.js';
import { compile, planTiming } from './compile.js';
import { voice, mix } from './audio.js';
import { qa } from './qa.js';
import { FORMATS } from './styles.js';
import { validate as validateStory } from './story/validate.js';
import { loadLedger, saveLedger, commitEpisode } from './story/ledger.js';
import * as ep from './story/produce.js';
const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const GM = join(ROOT, 'node_modules/.bin/givemotion');
const [cmd, projArg, ...rest] = process.argv.slice(2);
const flag = (n, d) => { const i = rest.indexOf('--' + n); return i < 0 ? d : (rest[i + 1]?.startsWith('--') || rest[i + 1] === undefined ? true : rest[i + 1]); };
const log = (...a) => console.log('›', ...a);
const J = (p) => JSON.parse(readFileSync(p, 'utf8'));
const run = (c, a, o = {}) => spawnSync(c, a, { encoding: 'utf8', stdio: o.inherit ? 'inherit' : 'pipe', maxBuffer: 1 << 28, ...o });

function dims(file) { const r = run('ffprobe', ['-v', 'error', '-show_entries', 'stream=width,height', '-of', 'csv=p=0', file]); const [w, h] = r.stdout.trim().split(',').map(Number); return { w, h }; }

function analyze(proj) {
  const dir = join(proj, 'assets'); const out = { images: {} };
  const files = existsSync(dir) ? run('ls', [dir]).stdout.split('\n').filter((f) => /\.(png|jpe?g|webp)$/i.test(f)) : [];
  const hasOcr = run('tesseract', ['--version']).status === 0;
  for (const f of files) {
    const p = join(dir, f); const d = dims(p); const e = { ...d, aspect: +(d.w / d.h).toFixed(3), ocr: [] };
    const px = run('ffmpeg', ['-v', 'error', '-i', p, '-vf', 'scale=8:8', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'], { encoding: 'buffer' }).stdout;
    if (px?.length) { let r = 0, g = 0, b = 0; for (let i = 0; i < px.length; i += 3) { r += px[i]; g += px[i + 1]; b += px[i + 2]; } const n = px.length / 3; e.avgColor = '#' + [r, g, b].map((v) => Math.round(v / n).toString(16).padStart(2, '0')).join(''); }
    if (hasOcr) {
      const t = run('tesseract', [p, 'stdout', '--psm', '11', 'tsv']).stdout.split('\n').slice(1);
      for (const l of t) { const c = l.split('\t'); if (c.length > 11 && +c[10] > 60 && c[11].trim()) e.ocr.push({ text: c[11].trim(), box: [+(c[6] / d.w).toFixed(4), +(c[7] / d.h).toFixed(4), +(c[8] / d.w).toFixed(4), +(c[9] / d.h).toFixed(4)] }); }
    }
    out.images['assets/' + f] = e;
  }
  out.ocr_available = hasOcr; writeFileSync(join(proj, 'analysis.json'), JSON.stringify(out, null, 1)); log(`analyzed ${files.length} image(s) → analysis.json (ocr: ${hasOcr})`); return out;
}

async function build(proj, { noVoice } = {}) {
  const sb = J(join(proj, 'storyboard.json')); const an = existsSync(join(proj, 'analysis.json')) ? J(join(proj, 'analysis.json')) : analyze(proj);
  const v = validate(sb, proj, an.images); v.warnings.forEach((w) => log('warn:', w));
  if (!v.ok) { console.error(v.errors.join('\n')); process.exit(2); }
  mkdirSync(join(proj, 'build'), { recursive: true });
  const t0 = Date.now(); const tts = noVoice && existsSync(join(proj, 'build/tts/tts_manifest.json')) ? J(join(proj, 'build/tts/tts_manifest.json')) : voice(proj, sb);
  log(`voice ${((Date.now() - t0) / 1000).toFixed(1)}s`);
  const timing = planTiming(sb, tts); const imageDims = {}; for (const s of sb.scenes) if (s.image) imageDims[s.image] = dims(join(proj, s.image));
  const modules = {}; for (const s of sb.scenes) if (s.kind === 'custom') modules[s.id] = (await import(pathToFileURL(join(proj, s.module)).href)).default[s.scene];
  const { html, cues } = compile(sb, timing, proj, { imageDims, modules });
  writeFileSync(join(proj, 'composition.html'), html); writeFileSync(join(proj, 'build/timing.json'), JSON.stringify({ timing, cues }, null, 1));
  const wav = mix(proj, sb, timing, cues, tts); log(`composition + audio ready, ${timing.total}s →`, wav); return { sb, timing };
}

function render(proj, { quality = 'standard', scene } = {}) {
  const { timing } = J(join(proj, 'build/timing.json')); const out = join(proj, 'build/out'); mkdirSync(out, { recursive: true });
  const silent = join(out, 'silent.mp4'); const args = ['render', join(proj, 'composition.html'), '-o', silent, '--quality', quality, '--muted', '--motion-blur', 'auto', '--cache-dir', join(proj, 'build/parts')];
  if (scene) { const s = timing.scenes.find((x) => x.id === scene); args.push('--frames', `${s.start.toFixed(2)}s-${(s.start + s.dur).toFixed(2)}s`); }
  const t0 = Date.now(); const r = run('python3', ['-c', 'import subprocess,sys,resource;r=subprocess.run(sys.argv[1:]);sys.stderr.write("MAXRSS_KB=%d\\n"%resource.getrusage(resource.RUSAGE_CHILDREN).ru_maxrss);sys.exit(r.returncode)', GM, ...args]); const peak = +(r.stderr.match(/MAXRSS_KB=(\d+)/)?.[1] || 0);
  if (r.status !== 0) { console.error(r.stdout, r.stderr.slice(-2000)); process.exit(3); }
  const secs = (Date.now() - t0) / 1000; log(`rendered video in ${secs.toFixed(1)}s (peak child RSS ${(peak / 1024).toFixed(0)} MB)`);
  if (scene) return;
  const final = join(out, 'video.mp4');
  const m = run('ffmpeg', ['-y', '-v', 'error', '-i', silent, '-i', join(proj, 'build/audio.wav'), '-map', '0:v', '-map', '1:a', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '192k', '-ar', '48000', '-shortest', '-movflags', '+faststart', final]);
  if (m.status !== 0) { console.error(m.stderr); process.exit(4); }
  writeFileSync(join(proj, 'build/render_stats.json'), JSON.stringify({ render_seconds: secs, quality, peak_rss_mb: Math.round(peak / 1024) }, null, 1)); log('final →', final); return final;
}

switch (cmd) {
  case 'doctor': {
    const chk = (n, c, a) => { const r = run(c, a); console.log((r.status === 0 ? '✔' : '✖'), n, r.status === 0 ? (r.stdout || r.stderr).split('\n')[0].slice(0, 80) : '(missing)'); };
    chk('node', 'node', ['--version']); chk('ffmpeg', 'ffmpeg', ['-version']); chk('givemotion', GM, ['--version']);
    chk('python venv', existsSync(join(ROOT, '.venv/bin/python')) ? join(ROOT, '.venv/bin/python') : 'python3', ['-c', 'import kokoro_onnx,soundfile,numpy;print("kokoro-onnx ok")']);
    console.log(existsSync(join(ROOT, 'models/kokoro-v1.0.int8.onnx')) ? '✔ kokoro model' : '✖ kokoro model (run scripts/install.sh)'); chk('tesseract (optional)', 'tesseract', ['--version']);
    { const cb = join(ROOT, '.venv-chatterbox/bin/python'); if (existsSync(cb)) chk('chatterbox (optional)', cb, ['-c', 'import chatterbox,perth;print("chatterbox ok, watermarker", perth.PerthImplicitWatermarker is not None)']); else console.log('· chatterbox not installed (optional; Kokoro fallback). See docs/SETUP.md'); }
    run(GM, ['doctor'], { inherit: true }); break; }
  case 'new': { const p = resolve(projArg); mkdirSync(join(p, 'assets'), { recursive: true }); writeFileSync(join(p, 'project.json'), JSON.stringify({ name: basename(p), format: flag('format', 'landscape'), duration: +flag('duration', 45), brief: '' }, null, 1)); log('created', p); break; }
  case 'analyze': analyze(resolve(projArg)); break;
  case 'voice': { const p = resolve(projArg); voice(p, J(join(p, 'storyboard.json'))); break; }
  case 'build': await build(resolve(projArg), { noVoice: !!flag('no-voice') }); break;
  case 'render': render(resolve(projArg), { quality: flag('quality', 'standard'), scene: flag('scene') }); break;
  case 'qa': { const p = resolve(projArg); const sb = J(join(p, 'storyboard.json')); const [W, H] = FORMATS[sb.format]; const { timing } = J(join(p, 'build/timing.json')); const r = qa(join(p, 'build/out/video.mp4'), { size: `${W}x${H}`, duration: timing.total }); writeFileSync(join(p, 'build/qa.json'), JSON.stringify(r, null, 1)); console.log(JSON.stringify(r, null, 1)); process.exit(r.pass ? 0 : 5); }
  case 'make': { const p = resolve(projArg); if (!existsSync(join(p, 'storyboard.json'))) { console.error('no storyboard.json — author it (see AGENTS.md) or run the director'); process.exit(1); } await build(p); render(p, { quality: flag('quality', 'standard') }); run(process.execPath, [fileURLToPath(import.meta.url), 'qa', p], { inherit: true }); break; }
  case 'story': { // studio story <check|voice|mix|render|make|commit|ideas> <episode-dir>
    const dir = resolve(rest[0] || '.'); const sp = join(dir, 'story.json'); const lp = join(ROOT, 'canon/continuity.json');
    const story = J(sp); const tp = join(dir, 'build/timing.json'); const ledger = loadLedger(lp);
    const check = () => { const r = validateStory(story, ledger, existsSync(tp) ? J(tp) : null); r.warnings.forEach((w) => log('warn:', w)); r.errors.forEach((e) => console.error('✖', e)); console.log(r.ok ? '✔ story valid' : '✖ story invalid'); return r.ok; };
    if (projArg === 'ideas') { const { forgeMany } = await import('./story/ideas.js'); const n = +(rest[1] || 5), seed = +(rest[2] || Date.now() % 100000); console.log(JSON.stringify(forgeMany(n, seed, (ledger.episodes || []).map((e) => e.principle)), null, 1)); break; }
    if (projArg === 'retime') { const { retime } = await import('./story/retime.js'); const r = retime(story, J(tp)); writeFileSync(sp, JSON.stringify(story, null, 1) + '\n'); console.log(JSON.stringify(r)); process.exit(r.problems.length ? 2 : 0); }
    if (projArg === 'check') process.exit(check() ? 0 : 2);
    if (projArg === 'voice') { const only = flag('only', ''); ep.voices(dir, story, { engine: flag('engine', ''), only: only ? only.split(',') : undefined, force: !!flag('force', '') }); log('voices + timing.json written'); break; }
    if (projArg === 'mix') { const t = J(tp); const wav = ep.mix(dir, story, t); log('audio →', wav); break; }
    if (projArg === 'commit') { if (!check()) process.exit(2); saveLedger(lp, commitEpisode(ledger, story)); log('committed', story.id, 'to canon/continuity.json'); break; }
    if (projArg === 'render') { log('video →', ep.render(dir)); break; }
    if (projArg === 'make') { mkdirSync(join(dir, 'build'), { recursive: true }); const t = ep.voices(dir, story); if (!validateStory(story, ledger, t).ok) { console.error('story invalid after voice timing; run: studio story check'); process.exit(2); }
      const v = ep.render(dir); const wav = ep.mix(dir, story, t); const out = ep.mux(v, wav, join(dir, 'build', story.id + '.mp4')); const r = qa(out, { size: '1080x1920', duration: story.duration }); writeFileSync(join(dir, 'build/qa.json'), JSON.stringify(r, null, 1)); console.log(JSON.stringify(r.checks)); log(r.pass ? 'QA pass →' : 'QA FAIL →', out); process.exit(r.pass ? 0 : 5); }
    console.log('studio story <check|voice|mix|render|make|commit|ideas> <episode-dir>'); break; }
  default: console.log('studio <doctor|story|new|analyze|voice|build|render|qa|make> <project> [--quality draft|standard|high] [--scene id]');
}
