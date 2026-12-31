// Kantong Bukti Eps 1. All props are original CSS/SVG.
import { BAG, ZOOM, timed } from './shots.js';

const rich = (s) => s.replace(/\*([^*]+)\*/g, '<b>$1</b>').replace(/\n/g, '<br>');
const receipt = `<div class="paper"><h3>NIGHT OWL CAFE</h3><p><span>1 x KOPI HITAM</span><span>28.000</span></p><p><span>BAYAR</span><span>TUNAI</span></p><div class="big">23.47</div><div class="code"></div></div>`;
const hand = (d, len, w) => `<line x1="150" y1="150" x2="150" y2="${150 - len}" stroke="#111" stroke-width="${w}" stroke-linecap="round" transform="rotate(${d} 150 150)"/>`;
const watch = (crown) => `<svg viewBox="-30 -10 420 320" width="600" height="457">${crown ? '<rect x="292" y="143" width="30" height="14" fill="#c9cbd0"/><rect x="320" y="126" width="28" height="48" rx="7" fill="#c9cbd0"/><circle cx="334" cy="150" r="42" fill="none" stroke="#e8462e" stroke-width="6"/>' : '<rect x="292" y="130" width="24" height="40" rx="6" fill="#8b8d92"/>'}<circle cx="150" cy="150" r="138" fill="#e9e6dc" stroke="#8b8d92" stroke-width="18"/>${Array.from({ length: 12 }, (_, i) => `<rect x="146" y="28" width="8" height="22" fill="#333" transform="rotate(${i * 30} 150 150)"/>`).join('')}${hand(352, 70, 12)}${hand(264, 108, 7)}<circle cx="150" cy="150" r="10" fill="#111"/><path d="M205 55 L178 105 L196 128 L170 175 M178 105 L140 92 M196 128 L245 150" fill="none" stroke="#fff" stroke-width="3"/></svg>`;
const phone = (inner) => `<div class="phone"><div class="clock">23.52</div>${inner}</div>`;
const msg = (time, text, cls = '') => `<div class="msg ${cls}"><small>N · ${time}</small>${text}</div>`;
const ITEMS = {
  receipt,
  watch: watch(false),
  crown: watch(true),
  idcard: `<div class="card"><div class="head">KARTU KARYAWAN</div><svg viewBox="0 0 100 100" width="220" height="220"><rect width="100" height="100" fill="#b9bec6"/><circle cx="50" cy="38" r="18" fill="#555b66"/><path d="M15 100 C18 68 82 68 85 100Z" fill="#555b66"/></svg><h3>WONGSO PRATAMA</h3><p>Divisi Akuntansi</p><p>No. 2291</p></div>`,
  phone: phone(msg('23.39', 'Aku sudah di depan.')),
  newmsg: phone(msg('23.39', 'Aku sudah di depan.') + msg('sekarang', 'Kamu sudah buka kantongnya?', 'new')),
  doctor: `<div class="paper note"><h3>SURAT DOKTER</h3><p>Pasien: Wongso Pratama</p><p>Diagnosis: aritmia</p><div class="big red">HINDARI<br>KAFEIN</div></div>`,
  back: `<div class="paper"><div class="hw">jangan<br>percaya<br>jamnya</div></div>`,
};

export default {
  episode({ id, q }) {
    const css = `<style>
.tbl{position:absolute;inset:0;background:radial-gradient(75% 55% at 50% 55%,#4a4439,#17150f 62%,#050505)}
.shot-s{position:absolute;inset:0;opacity:0}
.cam{position:absolute;inset:0;transform-origin:540px 1060px}
.bag{position:absolute;box-sizing:border-box;border-radius:30px;background:rgba(215,230,240,.13);border:4px solid rgba(230,240,250,.38);box-shadow:0 30px 60px rgba(0,0,0,.65);display:flex;flex-direction:column;align-items:center}
.seal{align-self:stretch;height:90px;background:#e8462e;color:#fff;font:700 40px/90px 'JetBrains Mono',monospace;text-align:center;border-radius:24px 24px 0 0;letter-spacing:.08em}
.body{flex:1;display:flex;align-items:center;justify-content:center;font-family:'JetBrains Mono',monospace}
.paper{width:560px;height:700px;box-sizing:border-box;padding:44px 36px;background:#f3efe2;color:#1c1a16;text-align:center}
.paper h3{margin:0 0 36px;font-size:44px;border-bottom:4px dashed #1c1a16;padding-bottom:24px}
.paper p{display:flex;justify-content:space-between;font-size:34px;margin:26px 0}
.big{margin-top:60px;font-size:120px;font-weight:800;line-height:1.1}.red{color:#c22d17;font-size:88px}
.code{margin:60px 30px 0;height:90px;background:repeating-linear-gradient(90deg,#1c1a16 0 6px,transparent 6px 11px,#1c1a16 11px 13px,transparent 13px 20px)}
.hw{font:italic 700 96px/1.7 'Playfair Display',serif;color:#1d3a8a;margin-top:50px;transform:rotate(-6deg)}
.card{width:540px;height:700px;background:#f4f4f2;color:#14161a;border-radius:30px;display:flex;flex-direction:column;align-items:center;gap:24px;overflow:hidden}
.card .head{align-self:stretch;background:#1f3a5f;color:#fff;font-size:36px;font-weight:700;text-align:center;padding:36px 0;margin-bottom:20px}
.card h3{margin:14px 0 0;font-size:48px}.card p{margin:0;font-size:34px}
.phone{width:460px;height:720px;background:#10131c;border:18px solid #2b2f38;border-radius:64px;box-sizing:border-box;padding:40px 24px;color:#fff;text-align:center}
.clock{font-size:96px;font-weight:700;margin-bottom:40px}
.msg{background:#2a3040;border-radius:26px;padding:24px;font-size:34px;line-height:1.35;text-align:left;margin-bottom:22px}
.msg small{display:block;font-size:24px;color:#9aa3bd;margin-bottom:8px}
.msg.new{background:#e8462e;opacity:0}.msg.new small{color:#fff}
.say{position:absolute;left:40px;right:40px;top:180px;height:320px;display:flex;align-items:center;justify-content:center;text-align:center;color:#fff;font:800 60px/1.35 'JetBrains Mono',monospace;text-shadow:0 4px 20px #000;opacity:0}
.say b,.sub{color:#ff6a4d}
.cardfull{position:absolute;inset:0;background:radial-gradient(75% 55% at 50% 50%,#3a3328,#15130e 62%,#050505);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:44px;font-family:'JetBrains Mono',monospace;color:#fff;text-align:center}
.cardfull h2{margin:0;font-size:120px;line-height:1.15;font-weight:800}.cardfull div{font-size:46px;letter-spacing:.12em}
</style>`;
    const html = []; const tl = []; const cues = [];
    timed().forEach((s, i) => {
      const sid = `${id}k${i}`, at = +s.start.toFixed(2), end = +(s.start + s.dur).toFixed(2);
      tl.push(`.set('${q} #${sid}',{opacity:1},${at})`);
      if (end < 90) tl.push(`.set('${q} #${sid}',{opacity:0},${end})`);
      if (s.item === 'title' || s.item === 'end') {
        const [h, a, b] = s.item === 'title' ? ['KANTONG<br>BUKTI', 'KASUS 0417', 'EPS 1 · STRUK 23.47'] : ['SIAPA<br>"N"?', 'BERSAMBUNG', 'EPS 2 · PESAN DARI N'];
        html.push(`<div class="shot-s" id="${sid}"><div class="cardfull"><h2>${h}</h2><div class="sub">${a}</div><div>${b}</div>${s.item === 'end' ? '<div style="font-size:30px;opacity:.6">Narasi: suara AI</div>' : ''}</div></div>`);
        tl.push(`.fromTo('${q} #${sid} h2',{scale:1},{scale:1.12,duration:${s.dur},ease:'none'},${at})`);
        cues.push({ t: at + 0.05, type: 'impact', gain: 1.1 });
        return;
      }
      html.push(`<div class="shot-s" id="${sid}"><div class="tbl"></div><div class="cam" id="${sid}c"><div class="bag" id="${sid}b" style="left:${BAG.x}px;top:${BAG.y}px;width:${BAG.w}px;height:${BAG.h}px"><div class="seal">BUKTI · ${s.tag}</div><div class="body">${ITEMS[s.item]}</div></div></div>${s.lines.map((l, k) => `<div class="say" id="${sid}t${k}"><span data-split="words">${rich(l)}</span></div>`).join('')}</div>`);
      tl.push(`.fromTo('${q} #${sid}b',{x:${BAG.fromX},rotation:${BAG.rot0}},{x:0,rotation:${BAG.rot1},duration:${BAG.dur},ease:'power1.out'},${(at + BAG.at).toFixed(2)})`,
        `.fromTo('${q} #${sid}c',{scale:1},{scale:1.04,duration:${(s.lineDur - 1.2).toFixed(2)},ease:'none'},${(at + 1.2).toFixed(2)})`,
        `.to('${q} #${sid}c',{scale:${ZOOM},duration:${(s.dur - s.lineDur - 0.1).toFixed(2)},ease:'power1.out'},${(at + s.lineDur).toFixed(2)})`);
      cues.push({ t: at + BAG.at + BAG.dur, type: 'impact', gain: 0.5 });
      s.lines.forEach((_, k) => {
        const a = at + 0.2 + k * s.lineDur, z = a + s.lineDur - 0.2;
        tl.push(`.fromTo('${q} #${sid}t${k}',{opacity:0,y:20},{opacity:1,y:0,duration:.3,ease:'power2.out'},${a.toFixed(2)})`);
        tl.push(`.from('${q} #${sid}t${k} .gm-word',{opacity:0,y:30,duration:.3,stagger:.22,ease:'power2.out'},${(a + 0.1).toFixed(2)})`);
        if (k < s.lines.length - 1) tl.push(`.to('${q} #${sid}t${k}',{opacity:0,duration:.2},${z.toFixed(2)})`);
        if (k) cues.push({ t: a, type: 'tick', gain: 1 });
      });
      if (s.item === 'newmsg') { tl.push(`.to('${q} #${sid} .msg.new',{opacity:1,duration:.3},${(at + 2.6).toFixed(2)})`); cues.push({ t: at + 2.6, type: 'shimmer', gain: 1.2 }); }
    });
    return { html: css + html.join(''), tl, cues };
  },
};
