// Hand-directed scenes for "Pip and Stage 101" (original characters, CSS-drawn; no third-party assets).
const f = (n) => (Math.round(n * 100) / 100).toString();
const ch = (id, x, y, t, l) => `<div class="pos" id="${id}" style="left:${x}px;top:${y}px"><div class="bx" style="--t:${t};--l:${l}"><div class="p hd"></div><div class="p tr"></div><div class="p ar al"></div><div class="p ar arr"></div><div class="p lg ll"></div><div class="p lg lr"></div></div></div>`;
const pf = (x, y, w, c, extra = '') => `<div class="pf" style="left:${x}px;top:${y}px;width:${w}px;--c:${c};${extra}"></div>`;
const walk = (q, id, at, dur, amp = 26, per = 0.26) => { let s = ''; for (let i = 0; i < Math.max(1, Math.round(dur / per)); i++) { const a = i % 2 ? amp : -amp, t = f(at + i * per); s += `.to('${q} #${id} .ll',{rotate:${a},duration:${per},ease:'sine.inOut'},${t}).to('${q} #${id} .lr',{rotate:${-a},duration:${per},ease:'sine.inOut'},${t}).to('${q} #${id} .al',{rotate:${-a},duration:${per},ease:'sine.inOut'},${t}).to('${q} #${id} .arr',{rotate:${a},duration:${per},ease:'sine.inOut'},${t})`; } return [s]; };
const jump = (q, id, at, dx, dy, h = 220, d = 0.75) => [`.to('${q} #${id}',{x:${dx},duration:${d},ease:'none'},${f(at)})`, `.to('${q} #${id}',{y:${-h},duration:${d / 2},ease:'power2.out'},${f(at)})`, `.to('${q} #${id}',{y:${dy},duration:${d / 2},ease:'power2.in'},${f(at + d / 2)})`, `.to('${q} #${id} .al',{rotate:150,duration:.2},${f(at)}).to('${q} #${id} .arr',{rotate:-150,duration:.2},${f(at)})`, `.to('${q} #${id} .al',{rotate:0,duration:.3},${f(at + d)}).to('${q} #${id} .arr',{rotate:0,duration:.3},${f(at + d)})`];
const clouds = (n, seed) => Array.from({ length: n }, (_, i) => `<div class="cloud" style="left:${(i * 337 + seed * 91) % 900}px;top:${(i * 211 + seed * 57) % 1100 - 300}px;width:${220 + (i * 83) % 200}px"></div>`).join('');
const PIP = ['#3b82ff', '#2a2f55'], FRIEND = ['#2ee6a6', '#5a2b6e'];

export default {
  tower({ id, q, dur, nar }) {
    const plats = Array.from({ length: 12 }, (_, k) => pf(k % 2 ? 640 : 120, 1250 - 220 * k, k === 0 ? 520 : 300, k % 3 === 0 ? '#ff4d8d' : k % 3 === 1 ? '#3be8ff' : '#ffd23f')).join('');
    const door = `<div style="position:absolute;left:460px;top:${1250 - 220 * 11 - 270}px;width:160px;height:270px;border-radius:80px 80px 0 0;background:#ffd23f;box-shadow:0 0 120px #ffd23f"></div>`;
    return {
      html: `<div class="cw" style="position:absolute;left:0;top:0;width:1080px;height:1920px">${clouds(9, 3)}${plats}${door}${ch(id + 'p', 300, 1250 - 316, PIP[0], PIP[1])}</div><div class="hud">OBBY · <b>100</b> PLATFORMS</div>`,
      tl: [`.fromTo('${q} .cw',{y:0},{y:1500,duration:${f(dur - nar - 0.3)},ease:'sine.inOut'},${f(nar)})`, `.from('${q} .hud',{y:-80,opacity:0,duration:.6,ease:'expo.out'},.3)`, ...walk(q, id + 'p', 0.4, 1.2, 8, 0.4), `.to('${q} #${id}p .al',{rotate:150,duration:.3},${f(nar + 3)})`],
      cues: [{ t: nar + 3, type: 'tick' }, { t: nar + 1, type: 'whoosh' }],
    };
  },
  falls({ id, q, dur, nar }) {
    const c1 = nar + 0.2, c2 = nar + 1.3, c3 = nar + 2.4;
    return {
      html: `<div class="cw" style="position:absolute;inset:0">${clouds(5, 8)}${pf(30, 1020, 300, '#3be8ff')}${pf(400, 930, 280, '#ff4d8d')}${pf(830, 840, 230, '#ffd23f')}<div class="lava" style="top:1320px"></div>${ch(id + 'p', 120, 1020 - 316, PIP[0], PIP[1])}</div>
<div class="hud">FAILS <b id="${id}n">0</b></div>${[0, 1, 2, 3, 4, 5].map((i) => `<div class="sp" id="${id}s${i}" style="position:absolute;left:${300 + i * 20}px;top:1250px;width:26px;height:26px;border-radius:50%;background:#ffb02e;opacity:0"></div>`).join('')}`,
      tl: [`.from('${q} .hud',{y:-80,opacity:0,duration:.5,ease:'expo.out'},.2)`, `.to('${q} .lava',{x:-40,duration:${f(dur)},ease:'sine.inOut'},0)`,
        ...walk(q, id + 'p', 0.2, 0.6, 10, 0.3), ...jump(q, id + 'p', c1, 370, -90, 200, 0.7), ...jump(q, id + 'p', c2 + 0.1, 370 + 430, -90 - 90, 200, 0.7).slice(0, 1),
        // the second jump is too short: falls into the lava
        `.to('${q} #${id}p',{x:${370 + 300},duration:.5,ease:'none'},${f(c3)})`, `.to('${q} #${id}p',{y:${-90 - 180},duration:.25,ease:'power2.out'},${f(c3)})`, `.to('${q} #${id}p',{y:560,rotate:540,duration:.7,ease:'power2.in'},${f(c3 + 0.25)})`, `.to('${q} #${id}p',{opacity:0,duration:.2},${f(c3 + 0.85)})`,
        ...[0, 1, 2, 3, 4, 5].map((i) => `.fromTo('${q} #${id}s${i}',{opacity:1,x:0,y:0},{opacity:0,x:${(i - 2.5) * 90},y:${-260 - (i % 3) * 90},duration:.8,ease:'power2.out'},${f(c3 + 0.9)})`),
        `.fromTo('${q} .cw',{x:0},{x:0,duration:.01},${f(c3 + 0.9)})`, `.to('${q} .cw',{x:14,duration:.06,ease:'none'},${f(c3 + 0.9)}).to('${q} .cw',{x:-14,duration:.06,ease:'none'},${f(c3 + 0.96)}).to('${q} .cw',{x:8,duration:.06,ease:'none'},${f(c3 + 1.02)}).to('${q} .cw',{x:0,duration:.1,ease:'none'},${f(c3 + 1.08)})`,
        `.fromTo('${q} .hud',{scale:1},{scale:1.18,duration:.25,ease:'back.out(2)'},${f(c3 + 1.2)}).to('${q} .hud',{scale:1,duration:.4},${f(c3 + 1.5)})`],
      js: [`gm.onFrame('${q}',(t)=>{const a=${f(c3 + 1.3)},b=${f(c3 + 4.2)};const p=Math.min(1,Math.max(0,(t-a)/(b-a)));const e=p<.5?2*p*p:1-Math.pow(-2*p+2,2)/2;document.querySelector('#${id}n').textContent=t<${f(c3 + 1)}?'0':String(Math.max(1,Math.round(99*e)));});`],
      cues: [{ t: c1, type: 'tick' }, { t: c1 + 0.7, type: 'pop' }, { t: c3 + 0.9, type: 'impact' }],
    };
  },
  helper({ id, q, dur, nar }) {
    const arrive = nar + 0.6, reach = nar + 2.8, hop = nar + 3.8;
    return {
      html: `<div class="cw" style="position:absolute;inset:0">${clouds(5, 5)}${pf(40, 1230, 420, '#3be8ff')}<div style="position:absolute;left:520px;top:860px;width:600px;height:1100px;background:linear-gradient(#ff4d8d 0 40px,#7a2a6a 40px);border-radius:14px"></div>${ch(id + 'p', 200, 1230 - 316, PIP[0], PIP[1])}${ch(id + 'f', 1150, 860 - 316, FRIEND[0], FRIEND[1])}<div id="${id}r" style="position:absolute;left:470px;top:760px;width:140px;height:140px;border-radius:50%;border:10px solid #ffd23f;opacity:0"></div></div>`,
      tl: [`.fromTo('${q} #${id}p',{y:0},{y:-14,duration:.9,ease:'sine.inOut'},0)`, `.to('${q} #${id}p .al',{rotate:20,duration:.4},.2)`,
        `.to('${q} #${id}f',{x:${-470},duration:1.4,ease:'power2.out'},${f(arrive)})`, ...walk(q, id + 'f', arrive, 1.3, 24, 0.26),
        `.to('${q} #${id}f .al',{rotate:55,duration:.5,ease:'back.out(1.6)'},${f(reach)})`, `.to('${q} #${id}f',{y:30,rotate:-8,duration:.5,ease:'sine.out'},${f(reach)})`,
        ...jump(q, id + 'p', hop, 330, -370, 260, 0.9), `.fromTo('${q} #${id}r',{opacity:1,scale:.3},{opacity:0,scale:2.4,duration:.8,ease:'power2.out'},${f(hop + 0.85)})`,
        `.to('${q} #${id}f',{y:0,rotate:0,duration:.5},${f(hop + 0.9)})`, `.to('${q} #${id}f .al',{rotate:0,duration:.4},${f(hop + 0.9)})`],
      cues: [{ t: arrive, type: 'whoosh' }, { t: reach + 0.3, type: 'tick' }, { t: hop + 0.85, type: 'pop' }, { t: hop + 0.9, type: 'shimmer', gain: 0.5 }],
    };
  },
  climb({ id, q, dur, nar }) {
    const P = [[30, 1250], [250, 1130], [470, 1010], [690, 890]]; const t0 = nar + 0.4;
    const hops = [0, 1, 2].map((i) => t0 + i * 1.3);
    return {
      html: `<div class="cw" style="position:absolute;left:0;top:0;width:1080px;height:1920px">${clouds(8, 2)}${P.map(([x, y], i) => pf(x, y, 320, ['#3be8ff', '#ff4d8d', '#ffd23f', '#2ee6a6'][i])).join('')}<div style="position:absolute;left:790px;top:690px;width:140px;height:200px;border-radius:60px 60px 0 0;background:#ffd23f;box-shadow:0 0 120px #ffd23f"></div>${ch(id + 'p', 60, 1250 - 316, PIP[0], PIP[1])}${ch(id + 'f', 190, 1250 - 316, FRIEND[0], FRIEND[1])}</div><div class="hud">STAGE <b id="${id}n">97</b></div>`,
      tl: [`.from('${q} .hud',{y:-80,opacity:0,duration:.5,ease:'expo.out'},.2)`,
        ...[0, 1, 2].flatMap((i) => [...jump(q, id + 'p', hops[i], (P[i + 1][0] - P[0][0]), (P[i + 1][1] - P[0][1]), 170, 0.6), ...jump(q, id + 'f', hops[i] + 0.15, (P[i + 1][0] - P[0][0]) + (i === 2 ? 0 : 0), (P[i + 1][1] - P[0][1]), 170, 0.6)]),
        `.to('${q} .cw',{y:240,duration:${f(dur - 0.8)},ease:'sine.inOut'},.4)`, `.fromTo('${q} .hud',{scale:1},{scale:1.2,duration:.25,ease:'back.out(2)'},${f(hops[2] + 0.7)}).to('${q} .hud',{scale:1,duration:.4},${f(hops[2] + 1)})`],
      js: [`gm.onFrame('${q}',(t)=>{const n=t<${f(hops[0] + 0.6)}?97:t<${f(hops[1] + 0.6)}?98:t<${f(hops[2] + 0.6)}?99:100;document.querySelector('#${id}n').textContent=n;});`],
      cues: hops.flatMap((h) => [{ t: h, type: 'tick' }, { t: h + 0.65, type: 'pop' }]),
    };
  },
  door({ id, q, dur, nar }) {
    const open = nar + 1.8, sign = open + 0.9, cheer = sign + 1.0;
    return {
      html: `<div class="cw" style="position:absolute;inset:0">${clouds(6, 6)}${pf(160, 1230, 760, '#ffd23f')}
<div id="${id}glow" style="position:absolute;left:340px;top:640px;width:400px;height:590px;border-radius:200px 200px 0 0;background:radial-gradient(#fff,#ffd23f 50%,#ff9d2e);opacity:0;filter:blur(8px)"></div>
<div style="position:absolute;left:360px;top:690px;width:360px;height:540px;border-radius:180px 180px 0 0;background:#2a1b5e;overflow:hidden"><div id="${id}l" style="position:absolute;left:0;top:0;width:180px;height:100%;background:#ffb02e"></div><div id="${id}r" style="position:absolute;right:0;top:0;width:180px;height:100%;background:#ffb02e"></div></div>
<div class="sign" id="${id}sg" style="left:270px;top:350px;width:540px;opacity:0"><span>STAGE<br>101</span></div>
${ch(id + 'p', -200, 1230 - 316, PIP[0], PIP[1])}${ch(id + 'f', -360, 1230 - 316, FRIEND[0], FRIEND[1])}</div>`,
      tl: [`.to('${q} #${id}p',{x:${330},duration:1.5,ease:'power2.out'},.4)`, `.to('${q} #${id}f',{x:${330},duration:1.6,ease:'power2.out'},.4)`, ...walk(q, id + 'p', 0.4, 1.4, 24), ...walk(q, id + 'f', 0.4, 1.5, 24),
        `.fromTo('${q} #${id}glow',{opacity:0},{opacity:1,duration:.6},${f(open)})`, `.to('${q} #${id}l',{x:-180,duration:.9,ease:'power3.inOut'},${f(open)})`, `.to('${q} #${id}r',{x:180,duration:.9,ease:'power3.inOut'},${f(open)})`,
        `.fromTo('${q} #${id}sg',{opacity:0,scale:.3,rotate:-12,y:-100},{opacity:1,scale:1,rotate:-3,y:0,duration:.7,ease:'back.out(2)'},${f(sign)})`,
        ...jump(q, id + 'p', cheer, 0, 0, 160, 0.5), ...jump(q, id + 'f', cheer + 0.2, 0, 0, 160, 0.5), ...jump(q, id + 'p', cheer + 0.9, 0, 0, 160, 0.5).map((x) => x),
        `.to('${q} .cw',{scale:1.06,duration:${f(dur)},ease:'sine.inOut'},0)`],
      cues: [{ t: open, type: 'shimmer' }, { t: sign, type: 'impact', gain: 0.7 }, { t: cheer, type: 'pop' }, { t: cheer + 0.9, type: 'pop' }],
    };
  },
};
