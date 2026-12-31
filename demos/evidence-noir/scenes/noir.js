// "Evidence Bag" teaser: all props CSS/SVG-drawn originals.
import { BAGS } from './motion.js';

const bag = (id, b, label, inner) => `<div class="bag" id="${id}" style="left:${b.x}px;top:${b.y}px;width:${b.w}px;height:${b.h}px"><div class="seal">EVIDENCE · ${label}</div>${inner}</div>`;
const slide = (q, id, b) => `.fromTo('${q} #${id}',{x:${b.fromX},rotation:${b.rot0}},{x:0,rotation:${b.rot1},duration:${b.dur},ease:'power1.out'},${b.at})`;
const line = (q, id, at, out) => [`.fromTo('${q} #${id}',{opacity:0,y:20},{opacity:1,y:0,duration:.3,ease:'power2.out'},${at})`, `.to('${q} #${id}',{opacity:0,duration:.2},${out})`];
const hand = (deg, len, w) => `<line x1="150" y1="150" x2="150" y2="${150 - len}" stroke="#111" stroke-width="${w}" stroke-linecap="round" transform="rotate(${deg} 150 150)"/>`;

export default {
  table({ id, q }) {
    const receipt = `<div class="paper"><h3>NIGHT OWL CAFE</h3><p><span>1 x BLACK COFFEE</span><span>2.40</span></p><p><span>PAID</span><span>CASH</span></p><div class="time" id="${id}tm">11:47 PM</div><div class="code"></div></div>`;
    const watch = `<svg class="watch" viewBox="0 0 300 300" width="340" height="340"><circle cx="150" cy="150" r="138" fill="#e9e6dc" stroke="#8b8d92" stroke-width="18"/>${Array.from({ length: 12 }, (_, i) => `<rect x="146" y="28" width="8" height="22" fill="#333" transform="rotate(${i * 30} 150 150)"/>`).join('')}${hand(352, 70, 12)}${hand(264, 108, 7)}<circle cx="150" cy="150" r="10" fill="#111"/><path d="M205 55 L178 105 L196 128 L170 175 M178 105 L140 92 M196 128 L245 150" fill="none" stroke="#fff" stroke-width="3" opacity=".9"/></svg>`;
    const css = `<style>
.tbl{position:absolute;inset:0;background:radial-gradient(75% 55% at 50% 48%,#4a4439,#17150f 62%,#050505)}
.bag{position:absolute;box-sizing:border-box;border-radius:26px;background:rgba(215,230,240,.13);border:4px solid rgba(230,240,250,.38);box-shadow:0 30px 60px rgba(0,0,0,.65)}
.seal{height:74px;background:#e8462e;color:#fff;font:700 32px/74px 'JetBrains Mono',monospace;text-align:center;border-radius:20px 20px 0 0;letter-spacing:.08em}
.paper{position:absolute;left:70px;top:118px;width:452px;height:540px;background:#f3efe2;color:#1c1a16;font-family:'JetBrains Mono',monospace;text-align:center;padding:30px 28px;box-sizing:border-box}
.paper h3{margin:0 0 30px;font-size:34px;border-bottom:4px dashed #1c1a16;padding-bottom:20px}
.paper p{display:flex;justify-content:space-between;font-size:28px;margin:18px 0}
.time{margin-top:44px;font-size:70px;font-weight:800;padding:12px 0;border:6px solid transparent;border-radius:16px}
.code{margin:38px 30px 0;height:70px;background:repeating-linear-gradient(90deg,#1c1a16 0 6px,transparent 6px 11px,#1c1a16 11px 13px,transparent 13px 20px)}
.watch{position:absolute;left:86px;top:110px}
.say{position:absolute;left:60px;right:60px;top:150px;height:250px;display:flex;align-items:center;justify-content:center;text-align:center;color:#fff;font:800 66px/1.2 'JetBrains Mono',monospace;text-shadow:0 4px 20px #000;opacity:0}
.say b{color:#ff6a4d}
.end{position:absolute;inset:0;background:#050505;opacity:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:40px;font-family:'JetBrains Mono',monospace;color:#fff;text-align:center}
.end h2{margin:0;font-size:132px;line-height:1.1;font-weight:800}.end div{font-size:44px;letter-spacing:.2em;color:#ff6a4d}
</style>`;
    return {
      html: `${css}<div class="tbl"></div>${bag(id + 'a', BAGS.receipt, 'A', receipt)}${bag(id + 'b', BAGS.watch, 'B', watch)}
<div class="say" id="${id}t1">THIS RECEIPT WAS<br>PRINTED AT 11:47.</div>
<div class="say" id="${id}t2"><span>THE VICTIM'S WATCH<br>STOPPED AT <b>11:44</b>.</span></div>
<div class="say" id="${id}t3"><span>SO WHO BOUGHT<br>THE <b>COFFEE?</b></span></div>
<div class="end" id="${id}e"><h2>EVIDENCE<br>BAG</h2><div>CASE 0417</div></div>`,
      tl: [slide(q, id + 'a', BAGS.receipt), slide(q, id + 'b', BAGS.watch),
        ...line(q, id + 't1', 0.6, 2.9), ...line(q, id + 't2', 3.3, 5.7), ...line(q, id + 't3', 6.0, 7.9),
        `.to('${q} #${id}tm',{borderColor:'#e8462e',color:'#c22d17',duration:.3},6.0)`,
        `.to('${q} #${id}e',{opacity:1,duration:.35},8.2)`,
        `.from('${q} #${id}e h2',{scale:1.15,duration:1.4,ease:'power2.out'},8.2)`],
      cues: [{ t: 1.3, type: 'impact', gain: 0.6 }, { t: 4.0, type: 'impact', gain: 0.6 }, ...[4.6, 5.1, 5.6].map((t) => ({ t, type: 'tick' })), { t: 6.0, type: 'pop' }, { t: 8.2, type: 'impact', gain: 1.2 }],
    };
  },
};
