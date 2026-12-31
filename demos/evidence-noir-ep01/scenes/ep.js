// Kantong Bukti Eps 1 (and its teaser). Props are the series' reference renders (series/kantong-bukti/assets);
// text is added here. Every prop keeps one state across shots.
import { img } from './props.js';
import { BAG, ZOOM, SHOTS, timed } from './shots.js';

const rich = (s) => s.replace(/\*([^*]+)\*/g, '<b>$1</b>').replace(/\n/g, '<br>');

export const build = (SHOTLIST) => ({
  episode({ id, q }) {
    const total = SHOTLIST.reduce((a, s) => a + s.dur, 0);
    const css = `<style>
.tbl{position:absolute;inset:-30px;width:1140px;height:1980px}
.shade{position:absolute;inset:0;background:linear-gradient(#050505 0,rgba(5,5,5,.8) 22%,rgba(5,5,5,0) 38%,rgba(5,5,5,0) 78%,#050505)}
.shot-s{position:absolute;inset:0;opacity:0;overflow:hidden;background:#050505}
.cam{position:absolute;inset:0;transform-origin:540px 1060px}
.bag{position:absolute}
.plate{position:absolute;left:-50px;top:-60px}
.plate.new{opacity:0}
.say{position:absolute;left:40px;right:40px;top:180px;height:320px;display:flex;align-items:center;justify-content:center;text-align:center;color:#fff;font:800 60px/1.35 'JetBrains Mono',monospace;text-shadow:0 4px 20px #000;opacity:0}
.say b,.sub{color:#ff6a4d}
.cardfull{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:44px;font-family:'JetBrains Mono',monospace;color:#fff;text-align:center;text-shadow:0 4px 24px #000}
.cardfull.low{justify-content:flex-end;padding-bottom:150px;gap:30px;background:linear-gradient(transparent 45%,rgba(5,5,5,.92) 72%)}
.hero{position:absolute;inset:0;width:1080px;height:1920px;object-fit:cover}.hero.dim{filter:blur(5px) brightness(.38)}
.cardfull h2{margin:0;font-size:120px;line-height:1.15;font-weight:800}.cardfull div{font-size:46px;letter-spacing:.12em}
</style>`;
    const html = []; const tl = []; const cues = [];
    timed(SHOTLIST).forEach((s, i) => {
      const sid = `${id}k${i}`, at = +s.start.toFixed(2), end = +(s.start + s.dur).toFixed(2);
      tl.push(`.set('${q} #${sid}',{opacity:1},${at})`);
      if (end < total) tl.push(`.set('${q} #${sid}',{opacity:0},${end})`);
      if (s.item === 'title' || s.item === 'end') {
        const [h, a, b] = s.card || (s.item === 'title' ? ['KANTONG<br>BUKTI', 'KASUS 0417', 'EPS 1 · STRUK 23.47'] : ['SIAPA<br>"N"?', 'BERSAMBUNG', 'EPS 2 · PESAN DARI N']);
        html.push(`<div class="shot-s" id="${sid}">${s.item === 'title' ? img('bg_cafe.jpg', 1080, 1920, 'hero dim') : img('nadya_siluet.jpg', 1080, 1920, 'hero')}<div class="cardfull ${s.item === 'end' ? 'low' : ''}"><h2>${h}</h2><div class="sub">${a}</div><div>${b}</div>${s.item === 'end' ? '<div style="font-size:30px;opacity:.6">Narasi: suara AI</div>' : ''}</div></div>`);
        tl.push(`.fromTo('${q} #${sid} .hero',{scale:1},{scale:1.08,duration:${s.dur},ease:'none'},${at})`);
        tl.push(`.fromTo('${q} #${sid} h2',{scale:1},{scale:1.08,duration:${s.dur},ease:'none'},${at})`);
        cues.push({ t: at + 0.05, type: 'impact', gain: 1.1 });
        return;
      }
      const plate = (name, cls = '') => img(`plates/${name}.png`, 800, 1000, `plate ${cls}`);
      const stack = s.item === 'newmsg' ? plate('phone') + plate('newmsg', 'new') : plate(s.item);
      html.push(`<div class="shot-s" id="${sid}">${img('plates/table.jpg', 1140, 1980, 'tbl')}<div class="shade"></div><div class="cam" id="${sid}c"><div class="bag" id="${sid}b" style="left:${BAG.x}px;top:${BAG.y}px;width:${BAG.w}px;height:${BAG.h}px">${stack}</div></div>${s.lines.map((l, k) => `<div class="say" id="${sid}t${k}"><span data-split="words">${rich(l)}</span></div>`).join('')}</div>`);
      tl.push(`.fromTo('${q} #${sid}b',{x:${BAG.fromX},rotation:${BAG.rot0}},{x:0,rotation:${BAG.rot1},duration:${BAG.dur},ease:'power1.out'},${(at + BAG.at).toFixed(2)})`,
        `.fromTo('${q} #${sid}c',{scale:1},{scale:1.04,duration:${Math.max(0.1, s.lineDur - 1.2).toFixed(2)},ease:'none'},${(at + 1.2).toFixed(2)})`,
        `.to('${q} #${sid}c',{scale:${ZOOM},duration:${(s.dur - s.lineDur - 0.1).toFixed(2)},ease:'power1.out'},${(at + s.lineDur).toFixed(2)})`);
      cues.push({ t: at + BAG.at + BAG.dur, type: 'impact', gain: 0.5 });
      s.lines.forEach((_, k) => {
        const a = at + 0.2 + k * s.lineDur, z = a + s.lineDur - 0.2;
        tl.push(`.fromTo('${q} #${sid}t${k}',{opacity:0,y:20},{opacity:1,y:0,duration:.3,ease:'power2.out'},${a.toFixed(2)})`);
        tl.push(`.from('${q} #${sid}t${k} .gm-word',{opacity:0,y:30,duration:.3,stagger:.22,ease:'power2.out'},${(a + 0.1).toFixed(2)})`);
        if (k < s.lines.length - 1) tl.push(`.to('${q} #${sid}t${k}',{opacity:0,duration:.2},${z.toFixed(2)})`);
        if (k) cues.push({ t: a, type: 'tick', gain: 1 });
      });
      if (s.item === 'newmsg') { tl.push(`.to('${q} #${sid} .plate.new',{opacity:1,duration:.3},${(at + s.msgAt).toFixed(2)})`); cues.push({ t: at + s.msgAt, type: 'shimmer', gain: 1.2 }); }
    });
    return { html: css + html.join(''), tl, cues };
  },
});

export default build(SHOTS);
