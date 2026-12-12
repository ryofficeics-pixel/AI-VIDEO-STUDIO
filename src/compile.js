// storyboard + timing -> one givemotion composition (HTML) + audio cues.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { STYLES, FORMATS, TRANSITIONS } from './styles.js';

const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const rich = (s) => esc(s).replace(/\*([^*]+)\*/g, '<em>$1</em>');
const r2 = (n) => Math.round(n * 100) / 100;

export const TRANS_LEN = 0.5;
/** Scene timing from narration durations. */
export function planTiming(sb, tts) {
  let t = 0; const out = [];
  sb.scenes.forEach((s, i) => {
    const tr = i === 0 ? 0 : TRANS_LEN;
    const narr = tts?.[s.id];
    const offset = i === 0 ? 0.45 : tr + 0.15;
    const dur = Math.max(s.minDuration || 2.5, narr ? offset + narr.duration + 0.55 : 2.5);
    const start = t - tr; // overlap with previous
    out.push({ id: s.id, start: i === 0 ? 0 : start, dur: r2(dur), offset: r2(offset), narr: narr ? r2(narr.duration) : 0, tr });
    t = (i === 0 ? 0 : start) + dur;
  });
  return { scenes: out, total: r2(t) };
}

function captionChunks(text, perChunk) {
  const w = text.trim().split(/\s+/); const ch = [];
  for (let i = 0; i < w.length; i += perChunk) ch.push(w.slice(i, i + perChunk).join(' '));
  return ch;
}

export function compile(sb, timing, projDir, opts = {}) {
  const st = { ...STYLES[sb.direction.style], ...(sb.direction.palette || {}) };
  const [W, H] = FORMATS[sb.format];
  const portrait = H > W, square = H === W;
  const u = portrait ? 1 : square ? 0.8 : 1; // type scale
  const cues = []; const scenesHtml = []; const js = [];
  const trList = sb.direction.transitions?.length ? sb.direction.transitions : TRANSITIONS;
  const capY = portrait ? H * 0.74 : square ? H * 0.8 : H * 0.82;
  const capSize = Math.round((portrait ? 66 : square ? 54 : 52));
  const perChunk = portrait ? 3 : 5;

  sb.scenes.forEach((s, i) => {
    const T = timing.scenes[i]; const id = s.id; const q = `#${id}`;
    const tr = i === 0 ? '' : ` data-transition="${esc(s.transition || trList[(i - 1 + (s.variant || 0)) % trList.length])} ${TRANS_LEN} expo.inOut"`;
    const body = []; const tl = []; // tl: timeline chain strings
    const seed = (s.variant || 0) + i * 7;
    const blob = (k) => { const a = (seed * 53 + k * 97) % 360; return { x: Math.round(Math.cos(a) * W * 0.25), y: Math.round(Math.sin(a) * H * 0.2) }; };
    const b1 = blob(1), b2 = blob(2);
    body.push(`<div class="bg"></div><div class="blob b1"></div><div class="blob b2"></div><div class="dots"></div>`);
    tl.push(`.from('${q} .b1',{opacity:0,scale:.6,duration:1.4,ease:'sine.out'},0)`, `.to('${q} .b1',{x:${b1.x},y:${b1.y},duration:${T.dur},ease:'sine.inOut'},0)`,
      `.to('${q} .b2',{x:${b2.x},y:${-b2.y},duration:${T.dur},ease:'sine.inOut'},0)`);
    const nar = T.offset;

    if (s.kind === 'title' || s.kind === 'outro') {
      const big = Math.round((portrait ? 150 : 170) * u);
      body.push(`<div class="center"><div class="kicker" id="${id}k">${esc(s.kicker || s.subtitle || '')}</div><h1 id="${id}t" data-split="words" style="font-size:${s.kind === 'outro' ? big * 0.82 : big}px">${rich(s.title)}</h1>${s.kind === 'outro' && s.tagline ? `<div class="tag" id="${id}g">${esc(s.tagline)}</div>` : ''}</div>`);
      tl.push(`.from('${q} h1 .gm-word',{y:${Math.round(180 * u)},opacity:0,rotate:6,filter:'blur(14px)',duration:.8,ease:'expo.out',stagger:.09},0)`,
        `.from('${q} .kicker',{y:30,opacity:0,duration:.7,ease:'expo.out'},.55)`,
        `.fromTo('${q} h1',{scale:.94},{scale:1.04,duration:${T.dur},ease:'sine.inOut'},.1)`);
      if (s.kind === 'outro') tl.push(`.from('${q} .tag',{y:40,opacity:0,duration:.8,ease:'expo.out'},.9)`);
      cues.push({ t: T.start + 0.15, type: s.kind === 'outro' ? 'shimmer' : 'impact', gain: 0.9 });
    }

    if (s.kind === 'custom') {
      const r = opts.modules[id]({ id, q, W, H, nar, dur: T.dur, narr: T.narr, start: T.start, st });
      body.push(r.html); tl.push(...(r.tl || [])); (r.js || []).forEach((x) => js.push(x)); (r.cues || []).forEach((c) => cues.push({ ...c, t: T.start + c.t }));
    }

    if (s.kind === 'statement') {
      const lines = s.lines || [];
      body.push(`<div class="center stmt">${s.kicker ? `<div class="kicker" id="${id}k">${esc(s.kicker)}</div>` : ''}${lines.map((l, k) => `<div class="ln" id="${id}l${k}" data-split="words" style="font-size:${Math.round((portrait ? 128 : 118) * u)}px">${rich(l)}</div>`).join('')}</div>`);
      const gap = Math.max(0.55, Math.min(1.1, (T.narr || 3) / (lines.length + 0.5)));
      lines.forEach((_, k) => {
        const at = nar + 0.1 + k * gap;
        tl.push(`.from('${q} #${id}l${k} .gm-word',{y:${Math.round(120 * u)},opacity:0,scale:.9,duration:.7,ease:'expo.out',stagger:.07},${r2(at)})`);
        cues.push({ t: T.start + at, type: 'pop', gain: 0.8 });
      });
      tl.push(`.from('${q} .kicker',{y:30,opacity:0,duration:.6,ease:'expo.out'},.3)`);
    }

    if (s.kind === 'stat') {
      const dec = String(s.value).includes('.') ? String(s.value).split('.')[1].length : 0;
      body.push(`<div class="center"><div class="kicker">${esc(s.kicker || '')}</div><div class="statv" id="${id}v" style="font-size:${Math.round((portrait ? 330 : 300) * u)}px">${esc(s.prefix || '')}<span id="${id}n">0</span>${esc(s.suffix || '')}</div><div class="tag" id="${id}g">${esc(s.label || '')}</div></div>`);
      const cs = nar + 0.25, cd = Math.min(2, Math.max(1, T.narr * 0.5));
      js.push(`gm.onFrame('${q}',(t)=>{const p=Math.min(1,Math.max(0,(t-${r2(cs)})/${r2(cd)}));const e=1-Math.pow(1-p,3);document.querySelector('#${id}n').textContent=(${+s.value}*e).toFixed(${dec});});`);
      tl.push(`.from('${q} .statv',{scale:.6,opacity:0,duration:.9,ease:'back.out(1.6)'},${r2(nar)})`, `.from('${q} .tag',{y:40,opacity:0,duration:.7,ease:'expo.out'},${r2(cs + cd)})`, `.from('${q} .kicker',{y:30,opacity:0,duration:.6,ease:'expo.out'},.3)`);
      cues.push({ t: T.start + cs, type: 'tick', gain: 0.8 }, { t: T.start + cs + cd, type: 'impact', gain: 0.8 });
    }

    if (s.kind === 'screenshot' || s.kind === 'product') {
      // image placement: contain-fit, aspect preserved, never stretched
      const dims = opts.imageDims?.[s.image] || { w: 1920, h: 1080 };
      const maxW = W * (portrait ? 0.84 : 0.8), maxH = H * (portrait ? 0.93 : 0.8);
      const k = Math.min(maxW / dims.w, maxH / dims.h); const sw = dims.w * k, sh = dims.h * k;
      const sx = (W - sw) / 2, sy = (H - sh) / 2;
      const holds = (s.holds?.length ? s.holds : [{ focus: null }]);
      const camFor = (h) => {
        if (!h.focus) return { x: 0, y: 0, z: 1 };
        const [bx, by, bw, bh] = h.focus; const bpx = bw * sw, hpx = bh * sh;
        const z = Math.min(h.zoom || 99, 2.6, (portrait ? 0.88 : 0.7) * W / bpx, (portrait ? 0.42 : 0.62) * H / hpx);
        const cx = sx + (bx + bw / 2) * sw, cy = sy + (by + bh / 2) * sh;
        return { z, x: W / 2 - cx * z, y: (portrait ? 0.4 : 0.46) * H - cy * z };
      };
      const frame = s.device === 'phone' || (!s.device && portrait) ? 'border-radius:44px' : 'border-radius:18px';
      const dev = s.device === 'browser' ? `<div class="bar2" style="left:${r2(sx)}px;top:${r2(sy - 46)}px;width:${r2(sw)}px"><i></i><i></i><i></i></div>` : '';
      let rings = '';
      const span = Math.max(1.5, T.dur - nar - 0.4);
      const cams = holds.map((h, hi) => ({ ...camFor(h), at: r2(h.at ?? (nar + 0.05 + (hi * (T.narr || span)) / holds.length)), h }));
      cams.forEach((c, hi) => {
        const end = hi + 1 < cams.length ? cams[hi + 1].at - 0.15 : T.dur - 0.3;
        (c.h.highlights || []).forEach((hl, ki) => {
          const [bx, by, bw, bh] = hl.box; const pad = 10 / c.z; const rid = `${id}r${hi}_${ki}`;
          rings += `<div class="ring${ki === 0 && c.h.focus ? ' spot' : ''}" id="${rid}" style="left:${r2(sx + bx * sw - pad)}px;top:${r2(sy + by * sh - pad)}px;width:${r2(bw * sw + 2 * pad)}px;height:${r2(bh * sh + 2 * pad)}px;border-width:${r2(7 / c.z)}px;border-radius:${r2(18 / c.z)}px"></div>`;
          const a = c.at + 0.95 + ki * 0.25;
          tl.push(`.fromTo('${q} #${rid}',{opacity:0,scale:1.15},{opacity:1,scale:1,duration:.45,ease:'back.out(1.8)'},${r2(a)})`, `.to('${q} #${rid}',{opacity:0,duration:.3,ease:'power2.in'},${r2(Math.max(a + 0.6, end))})`);
          cues.push({ t: T.start + a, type: 'pop', gain: 0.7 });
        });
      });
      body.push(`<div class="drift" id="${id}d"><div class="world" id="${id}w">${dev}<img class="shot" src="${esc((opts.imagePrefix || "") + s.image)}" style="left:${r2(sx)}px;top:${r2(sy)}px;width:${r2(sw)}px;height:${r2(sh)}px;${frame}">${rings}</div></div>`);
      cams.forEach((c, hi) => {
        if (hi === 0) tl.push(`.fromTo('${q} #${id}w',{x:${r2(c.x * 0.25)},y:${r2(c.y * 0.25 + 50)},scale:${r2(1 + (c.z - 1) * 0.25 - 0.06)}},{x:${r2(c.x)},y:${r2(c.y)},scale:${r2(c.z)},duration:${r2(Math.min(1.3, c.at + 0.9))},ease:'power3.inOut'},0)`);
        else tl.push(`.to('${q} #${id}w',{x:${r2(c.x)},y:${r2(c.y)},scale:${r2(c.z)},duration:.95,ease:'power3.inOut'},${c.at})`);
      });
      tl.push(`.fromTo('${q} #${id}d',{scale:1},{scale:1.035,duration:${T.dur},ease:'sine.inOut'},0)`);
      if (s.kind === 'product') body.push('<div class="vig"></div>');
    }

    // captions (burned in): proportional timing by characters
    if (s.narration && !opts.noCaptions) {
      const chunks = captionChunks(s.narration, perChunk); const total = chunks.reduce((a, c) => a + c.length + 1, 0); let acc = 0;
      body.push(`<div class="caps" style="top:${Math.round(capY)}px">${chunks.map((c, k) => `<div class="cap" id="${id}c${k}">${rich(c).replace(/(\w)/, '$1')}</div>`).join('')}</div>`);
      chunks.forEach((c, k) => {
        const t0 = nar + (acc / total) * T.narr; acc += c.length + 1; const t1 = nar + (acc / total) * T.narr;
        tl.push(`.fromTo('${q} #${id}c${k}',{opacity:0,y:24,scale:.92},{opacity:1,y:0,scale:1,duration:.16,ease:'power3.out'},${r2(t0)})`, `.to('${q} #${id}c${k}',{opacity:0,y:-14,duration:.2,ease:'power2.in'},${r2(Math.max(t0 + 0.25, t1 - 0.12))})`);
      });
    }
    if (i > 0) cues.push({ t: T.start + 0.05, type: 'whoosh', gain: 0.8 });
    scenesHtml.push(`<section class="scene" id="${id}" data-duration="${T.dur}"${tr}>${body.join('')}</section>`);
    js.push(`gm.timeline('${q}')${tl.join('')};`);
  });

  const html = `<!doctype html>
<html data-width="${W}" data-height="${H}" data-fps="30" data-duration="${timing.total}" data-background="${st.bg}">
<head><meta charset="utf-8">
<!-- Generated by AI-VIDEO-STUDIO from storyboard.json. Concept: ${esc(sb.direction.concept || '')} -->
<style>
:root{--bg:${st.bg};--bg2:${st.bg2};--ink:${st.ink};--accent:${st.accent};--accent2:${st.accent2};--muted:${st.muted}}
body{background:var(--bg);color:var(--ink);font-family:'${st.body}',sans-serif;margin:0}
.scene{overflow:hidden}
.bg{position:absolute;inset:0;background:radial-gradient(120% 90% at 50% 0%,var(--bg2),var(--bg) 70%)}
.blob{position:absolute;width:${Math.round(W * 0.8)}px;height:${Math.round(W * 0.8)}px;border-radius:50%;filter:blur(${Math.round(W * 0.1)}px);opacity:.32}
.b1{background:var(--accent);left:${-W * 0.2}px;top:${H * 0.1}px}.b2{background:var(--accent2);right:${-W * 0.25}px;bottom:${H * 0.05}px;opacity:.25}
.dots{position:absolute;inset:0;background-image:radial-gradient(rgba(255,255,255,.09) 2px,transparent 2px);background-size:56px 56px;opacity:.6}
.center{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;padding:0 ${Math.round(W * 0.07)}px ${Math.round(H * 0.12)}px;gap:${Math.round(28 * u)}px}
h1,.ln,.statv{font-family:'${st.display}',sans-serif;font-weight:${st.weight};line-height:.98;letter-spacing:-.02em;margin:0;text-wrap:balance}
em{font-style:normal;color:var(--accent)}
.kicker{font-size:${Math.round(44 * u)}px;font-weight:800;letter-spacing:.14em;text-transform:uppercase;color:var(--accent2)}
.tag{font-size:${Math.round(58 * u)}px;font-weight:800;color:var(--muted);max-width:90%}
.stmt{gap:${Math.round(34 * u)}px}.ln{display:block}
.statv{color:var(--accent);text-shadow:0 0 80px color-mix(in srgb,var(--accent) 50%,transparent)}
.drift,.world{position:absolute;left:0;top:0;width:${W}px;height:${H}px}.drift{transform-origin:50% 50%}.world{transform-origin:0 0}
.shot{position:absolute;display:block;box-shadow:0 40px 120px rgba(0,0,0,.6),0 0 0 3px rgba(255,255,255,.08)}
.bar2{position:absolute;height:46px;background:#1c2033;border-radius:18px 18px 0 0;display:flex;gap:10px;align-items:center;padding-left:18px}.bar2 i{width:14px;height:14px;border-radius:50%;background:#ff5f57}.bar2 i:nth-child(2){background:#febc2e}.bar2 i:nth-child(3){background:#28c840}
.ring{position:absolute;border:solid var(--accent);box-sizing:border-box;box-shadow:0 0 40px var(--accent)}
.ring.spot{box-shadow:0 0 0 4000px rgba(5,4,20,.58),0 0 40px var(--accent)}
.vig{position:absolute;inset:0;background:radial-gradient(90% 70% at 50% 45%,transparent 50%,rgba(0,0,0,.45))}
.caps{position:absolute;left:0;right:0;height:${Math.round(capSize * 2.6)}px;display:flex;justify-content:center}
.cap{position:absolute;top:0;font-family:'${st.display}',sans-serif;font-weight:900;font-size:${capSize}px;line-height:1.08;text-align:center;color:#fff;max-width:${Math.round(W * 0.86)}px;padding:${Math.round(capSize * 0.28)}px ${Math.round(capSize * 0.5)}px;border-radius:${Math.round(capSize * 0.55)}px;background:rgba(8,6,28,.72);backdrop-filter:blur(8px);text-shadow:0 3px 0 rgba(0,0,0,.35);text-wrap:balance}
.cap em{color:var(--accent)}
.pos{position:absolute;width:110px;height:320px}.bx{position:relative;width:110px;height:320px}.bx .p{position:absolute;box-sizing:border-box;border:4px solid rgba(0,0,0,.28)}
.bx .hd{left:10px;top:0;width:90px;height:90px;background:#f5c542;border-radius:16px}.bx .hd:before{content:"";position:absolute;left:20px;top:32px;width:12px;height:14px;background:#111;border-radius:50%;box-shadow:34px 0 0 #111}.bx .hd:after{content:"";position:absolute;left:26px;top:56px;width:30px;height:10px;border-bottom:5px solid #111;border-radius:0 0 30px 30px}
.bx .tr{left:0;top:90px;width:110px;height:120px;background:var(--t);border-radius:10px}.bx .ar{top:92px;width:34px;height:120px;background:#f5c542;border-radius:10px;transform-origin:50% 12px}.bx .al{left:-38px}.bx .arr{left:114px}
.bx .lg{top:206px;width:52px;height:114px;background:var(--l);border-radius:8px;transform-origin:50% 8px}.bx .ll{left:2px}.bx .lr{left:56px}
.pf{position:absolute;height:46px;border-radius:10px;background:linear-gradient(var(--c) 0 36%,color-mix(in srgb,var(--c) 50%,#000) 36%);box-shadow:0 14px 0 rgba(0,0,0,.28),inset 0 -4px 0 rgba(0,0,0,.2)}
.hud{position:absolute;left:50%;top:150px;transform:translateX(-50%);padding:18px 44px;border-radius:99px;background:rgba(8,6,28,.7);font-weight:900;font-size:64px;letter-spacing:.04em;white-space:nowrap;border:4px solid var(--accent)}.hud b{color:var(--accent)}
.lava{position:absolute;left:-60px;right:-60px;height:700px;background:linear-gradient(#ffb02e,#ff6a1a 12%,#e0262f 45%,#7a0f2e)}.lava:before{content:"";position:absolute;left:0;right:0;top:-34px;height:60px;background:radial-gradient(circle at 40px 50px,#ffb02e 38px,transparent 40px) 0 0/80px 60px repeat-x}
.cloud{position:absolute;height:70px;border-radius:99px;background:rgba(255,255,255,.14)}
.sign{position:absolute;padding:26px 48px;background:repeating-linear-gradient(-45deg,#ffd23f 0 34px,#1b1530 34px 68px);border:8px solid #fff;border-radius:18px;text-align:center}.sign span{display:block;background:#1b1530;color:#ffd23f;font-weight:900;font-size:110px;line-height:1;padding:12px 30px;border-radius:10px}

</style></head>
<body>
<div id="seq" data-sequence>
${scenesHtml.join('\n')}
</div>
<script>
${js.join('\n')}
</script>
</body></html>`;
  return { html, cues };
}
