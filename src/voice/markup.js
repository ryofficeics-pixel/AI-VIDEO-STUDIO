// Emotion-tagged narration format → ordered delivery segments.
// Line-level fields (story.json): emotion, intensity (0..1), pace (multiplier), pauseBefore, pauseAfter (s).
// Inline: [emotion] / [emotion 0.8] switch delivery for what follows; [pause 0.4] silence (s); *word* emphasis; [/] back to line default.
//   "[whisper]Shh...[/] [excited 0.9]We did it!"   Emotions: see config/voice.json.
import { createHash } from 'node:crypto';
export const EMOTIONS = ['neutral', 'warm', 'excited', 'surprise', 'suspense', 'whisper', 'laugh', 'sad', 'urgent', 'dramatic'];
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const TAG = /\[(\/|pause\s+[\d.]+|[a-z]+(?:\s+[\d.]+)?)\]/gi;

export function parseLine(line, cfg) {
  const base = { emotion: line.emotion || 'neutral', intensity: line.intensity ?? 0.6, pace: line.pace ?? 1 };
  const segs = []; let cur = { ...base }, pendingPause = line.pauseBefore || 0, last = 0, m;
  const push = (txt) => { const text = txt.replace(/\s+/g, ' ').trim(); if (!/[\p{L}\p{N}]/u.test(text)) return; segs.push({ ...cur, text: emphasise(text), pauseBefore: pendingPause }); pendingPause = 0; };
  TAG.lastIndex = 0;
  while ((m = TAG.exec(line.text))) {
    push(line.text.slice(last, m.index)); last = m.index + m[0].length;
    const t = m[1].toLowerCase().split(/\s+/);
    if (t[0] === '/') cur = { ...base };
    else if (t[0] === 'pause') pendingPause += +t[1] || 0;
    else { if (!EMOTIONS.includes(t[0])) throw new Error(`unknown emotion tag [${t[0]}] in line ${line.id}`); cur = { ...cur, emotion: t[0], intensity: t[1] !== undefined ? clamp(+t[1], 0, 1) : 0.8 }; }
  }
  push(line.text.slice(last));
  if (!segs.length) throw new Error(`line ${line.id} has no speakable text`);
  segs[segs.length - 1].pauseAfter = line.pauseAfter || 0;
  return segs.map((s) => resolve(s, cfg));
}
// *word* → WORD (engines read caps as stress)
const emphasise = (t) => t.replace(/\*([^*]+)\*/g, (_, w) => (w.replace(/[^\p{L}]/gu, '').length >= 4 ? w.toUpperCase() : w)); // CAPS stress only on longer words (short ALL-CAPS interjections make Chatterbox babble)

// preset interpolated by intensity: 0 → neutral, 1 → full preset (values between blend linearly)
export function resolve(seg, cfg) {
  const P = cfg.emotions[seg.emotion], N = cfg.emotions.neutral, k = clamp(seg.intensity, 0, 1) * 1.25 / 1; // 0.8 ≈ full preset
  const mix = (key) => N[key] + (P[key] - N[key]) * Math.min(k, 1.25);
  const params = { exaggeration: clamp(mix('exaggeration'), 0.25, 0.6), cfg: clamp(mix('cfg'), 0.5, 1), temperature: mix('temperature'), pace: mix('pace') * seg.pace, gainDb: mix('gainDb'), kSpeed: mix('kSpeed') * seg.pace, kPitch: mix('kPitch') };
  return { ...seg, params };
}
// cache key: changing text/emotion/params/engine/voice regenerates ONLY that segment
export const segmentKey = (seg, engine, voiceId) => createHash('sha1').update(JSON.stringify([engine, voiceId, seg.text, seg.params])).digest('hex').slice(0, 16);
