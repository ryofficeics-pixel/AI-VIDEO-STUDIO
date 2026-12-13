// Story validation: hook, structure, cast, pacing, continuity. Pure functions, no I/O.
export const HOOK_TYPES = ['unexpected-event', 'strange-object', 'bold-claim', 'experiment-gone-wrong', 'impossible-problem', 'visual-surprise'];
export const BEAT_ORDER = ['hook', 'problem', 'investigate', 'complication', 'payoff', 'twist', 'finale'];
export const REQUIRED_BEATS = ['hook', 'problem', 'payoff', 'finale'];
export const CUE_TYPES = ['whoosh', 'tick', 'pop', 'impact', 'shimmer', 'whirr', 'rattle', 'thump', 'crack', 'ding', 'zap', 'plink'];
const CAST = ['pip'];
const OPENER = /^\s*(hi|hello|hey|welcome|greetings|good (morning|day)|today|in this|let me introduce|my name|i'?m pip|i am pip|this is)\b/i;
import { cleanText } from './captions.js';
export const words = (s) => (s.match(/[\p{L}\p{N}']+/gu) || []).length;
export const estDuration = (text, speed = 1) => (text.replace(/(\p{L})-(\p{L})/gu, '$1$2').match(/[\p{L}\p{N}']+/gu) || []).length / 3.1 / speed + 0.3 + 0.2 * (text.match(/\.{3}|…/g) || []).length; // fallback when no TTS timing exists // fallback when no TTS timing exists

export function validate(story, ledger = { props: [], locations: [], episodes: [] }, timing = null) {
  const errors = [], warnings = [];
  const E = (m) => errors.push(m), W = (m) => warnings.push(m);
  const dur = story.duration;
  if (!(dur >= 55 && dur <= 70)) E(`duration ${dur}s outside 55–70 s`);
  if (!story.premise) E('missing premise');
  if (!story.principle?.name || !story.principle?.fact) E('missing principle (name + fact): every episode teaches one idea');

  // hook
  const h = story.hook;
  if (!h) E('missing hook'); else {
    if (!HOOK_TYPES.includes(h.type)) E(`hook.type "${h.type}" not in ${HOOK_TYPES.join(', ')}`);
    if (!(h.t <= 3)) E(`hook event at ${h.t}s — must happen within the first 3 s`);
    if (!h.visual || h.visual.length < 20) E('hook.visual must describe the on-screen event');
  }
  // cast
  for (const c of story.cast || []) if (!CAST.includes(c)) E(`unknown character "${c}" (approved cast: ${CAST.join(', ')})`);
  const lines = [...(story.lines || [])].sort((a, b) => a.t - b.t);
  for (const l of lines) if (l.who !== 'narrator' && !(story.cast || []).includes(l.who)) E(`line ${l.id}: speaker "${l.who}" not in cast`);
  // beats
  const beats = story.beats || [];
  if (!beats.length) E('no beats'); else {
    let t = 0, last = -1;
    for (const b of beats) {
      const i = BEAT_ORDER.indexOf(b.kind);
      if (i < 0) E(`beat ${b.id}: unknown kind "${b.kind}"`);
      else { if (i < last) E(`beat ${b.id}: "${b.kind}" out of order`); last = i; }
      if (Math.abs(b.t0 - t) > 0.01) E(`beat ${b.id}: starts at ${b.t0}, expected ${t} (beats must be contiguous)`);
      if (b.t1 <= b.t0) E(`beat ${b.id}: empty or negative length`);
      t = b.t1;
    }
    if (Math.abs(t - dur) > 0.01) E(`beats end at ${t}s, duration is ${dur}s`);
    for (const k of REQUIRED_BEATS) if (!beats.some((b) => b.kind === k)) E(`missing required beat "${k}"`);
    if (beats[0]?.kind !== 'hook') E('first beat must be the hook'); else if (beats[0].t1 > 3.5) E('hook beat must end by 3.5 s');
  }
  // dialogue / opener rules
  const first = lines[0];
  if (first && OPENER.test(cleanText(first.text))) E(`first line "${first.text}" is a greeting/self-introduction`);
  for (const l of lines) if (l.who === 'narrator' && l.t < 3) E(`narrator line ${l.id} starts before 3 s — the hook must be visual`);
  if (lines.filter((l) => l.who === 'narrator' && !l.explainer).length > 4) E('more than 4 narrator lines — show, don\'t tell (closing-explainer lines marked explainer:true are exempt)');
  if (lines.filter((l) => l.who !== 'narrator').length < 6) E('fewer than 6 character lines — needs real character interaction');
  // timing
  for (let i = 0; i < lines.length; i++) {
    const l = lines[i], d = timing?.[l.id]?.duration ?? l.dur ?? estDuration(cleanText(l.text), l.speed || 1), end = l.t + d;
    if (end > dur) E(`line ${l.id} ends at ${end.toFixed(1)}s, after the episode`);
    const n = lines[i + 1];
    if (n && end > n.t + 0.05) E(`line ${l.id} (${l.t}→${end.toFixed(1)}s) overlaps ${n.id} at ${n.t}s`);
    else if (n && n.t - end < 0.15 && l.who === n.who) W(`line ${l.id}→${n.id}: under 0.15 s of air`);
  }
  if (story.principle?.name && !lines.some((l) => cleanText(l.text).toLowerCase().includes(story.principle.name.toLowerCase()))) E(`principle "${story.principle.name}" is never named in dialogue`);
  // cues
  for (const c of story.cues || []) {
    if (!CUE_TYPES.includes(c.type)) E(`cue type "${c.type}" unknown`);
    if (c.t < 0 || c.t > dur) E(`cue ${c.type}@${c.t} outside episode`);
  }
  // continuity
  const intro = new Set(story.props?.introduces || []);
  for (const p of story.props?.uses || []) if (!(ledger.props || []).includes(p) && !intro.has(p)) E(`prop "${p}" not in continuity ledger and not introduced here`);
  for (const l of story.locations || []) if (!(ledger.locations || []).includes(l)) E(`location "${l}" not in ledger`);
  const eps = ledger.episodes || [];
  if (eps.some((e) => e.id === story.id)) W(`episode id ${story.id} already committed`);
  if (eps.slice(-3).some((e) => e.hook === h?.type && e.id !== story.id)) E(`hook type "${h?.type}" used in one of the last 3 episodes — vary the opening`);
  if (eps.some((e) => e.title?.toLowerCase() === story.title?.toLowerCase() && e.id !== story.id)) E('duplicate title');
  return { ok: errors.length === 0, errors, warnings };
}
