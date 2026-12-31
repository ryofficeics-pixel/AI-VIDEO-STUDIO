// Prop artwork (reference renders + added text). Rendered to textures by cycles/textures.js.
import { readFileSync } from 'node:fs';

export const uri = (f) => `data:image/${f.endsWith('png') ? 'png' : 'jpeg'};base64,${readFileSync(new URL(`../../../series/kantong-bukti/assets/${f}`, import.meta.url)).toString('base64')}`;
export const img = (f, w, h, cls = '') => `<img class="${cls}" src="${uri(f)}" width="${w}" height="${h}" alt="">`;
const prop = (file, w, h, over = '', cls = '') => `<div class="prop ${cls}" style="width:${w}px;height:${h}px">${img(file, w, h)}${over}</div>`;
const watch = (ring) => prop('watch.png', 357, 760, ring ? '<svg class="ring" viewBox="0 0 357 760"><circle cx="340" cy="392" r="46" fill="none" stroke="#e8462e" stroke-width="7"/></svg>' : '');
const phone = (cards) => prop('phone.png', 371, 780, `<div class="clock">02.17</div>${cards}`, 'phone');
const msg = (top, time, text, cls = '') => `<div class="msg ${cls}" style="top:${top}px"><small>N · ${time}</small>${text}</div>`;
const paper = (file, w, h, inner, cls) => prop(file, w, h, `<div class="ink ${cls}">${inner}</div>`);
const first = msg(262, '23.39', 'Aku sudah di depan.');
export const ITEMS = {
  receipt: paper('receipt.png', 432, 750, '<h3>NIGHT OWL<br>CAFE</h3><p><span>1 x KOPI HITAM</span><span>28.000</span></p><p><span>BAYAR</span><span>TUNAI</span></p><div class="big">23.47</div><div class="code"></div>', 'rc'),
  back: paper('receipt_back.png', 432, 750, '<div class="hw">jangan<br>percaya<br>jamnya</div>', 'bk'),
  watch: watch(false),
  crown: watch(true),
  idcard: `<div class="id">${img('lanyard.png', 103, 218)}<div class="clip"></div><div class="card"><div class="org"><i></i>KARTU KARYAWAN</div>${img('wongso_photo.jpg', 210, 224, 'photo')}<h3>WONGSO PRATAMA</h3><p>Divisi Akuntansi</p><div class="no">2291</div><div class="corner"></div></div></div>`,
  phone: phone(first),
  newmsg: phone(first + msg(398, 'sekarang', 'Kamu sudah buka kantongnya?', 'new')),
  doctor: paper('doctor.png', 520, 750, '<h3>SURAT DOKTER</h3><p>Pasien: Wongso Pratama</p><p>Diagnosis: aritmia</p><div class="big red">HINDARI<br>KAFEIN</div>', 'dr'),
};
export const PROP_CSS = `
.prop{position:relative;}.prop img{display:block}
.ring{position:absolute;inset:0;overflow:visible}
.ink{position:absolute;inset:0;box-sizing:border-box;color:#1c1a16;text-align:center}
.rc{padding:60px 40px}.rc h3{margin:0 0 28px;font-size:42px;line-height:1.15;border-bottom:3px dashed #1c1a16;padding-bottom:20px}
.rc p{display:flex;justify-content:space-between;font-size:26px;margin:24px 0}
.big{margin-top:44px;font-size:104px;font-weight:800;line-height:1.05}
.code{margin:54px 24px 0;height:80px;background:repeating-linear-gradient(90deg,#1c1a16 0 6px,transparent 6px 11px,#1c1a16 11px 13px,transparent 13px 20px)}
.hw{font:italic 700 82px/1.9 'Playfair Display',serif;color:#1d3a8a;margin-top:130px;transform:rotate(-6deg)}
.dr{padding:66px 40px}.dr h3{margin:0 0 80px;font-size:42px}.dr p{margin:0 0 26px;font-size:27px}.red{margin-top:50px;color:#c22d17;font-size:78px}
.id{display:flex;flex-direction:column;align-items:center}
.clip{width:30px;height:48px;border:8px solid #a9abb2;border-radius:14px;margin:-8px 0 -16px;box-sizing:border-box;position:relative}
.card{position:relative;width:420px;height:560px;background:#f4f4f2;color:#14161a;border-radius:26px;display:flex;flex-direction:column;align-items:center;gap:14px;overflow:hidden;padding-top:34px;box-sizing:border-box}
.org{display:flex;align-items:center;gap:14px;font-size:27px;font-weight:700;color:#1f3a5f}.org i{width:38px;height:38px;border-radius:50%;border:8px solid #1f3a5f;box-sizing:border-box}
.photo{object-fit:cover}.card h3{margin:6px 0 0;font-size:37px}.card p{margin:0;font-size:25px}.no{font-size:62px;font-weight:800}
.corner{position:absolute;right:0;bottom:0;border-style:solid;border-width:0 0 90px 140px;border-color:transparent transparent #2f5e9e transparent}
.phone{color:#fff;text-align:center}.clock{position:absolute;left:0;right:0;top:130px;font-size:82px;font-weight:700}
.msg{position:absolute;left:34px;width:303px;height:122px;box-sizing:border-box;border-radius:18px;padding:10px 16px;background:#c6c7ca;color:#111;font-size:27px;font-weight:700;line-height:1.3;text-align:left}
.msg small{display:block;font-size:18px;color:#444b5e}
.msg.new{background:#e8462e;color:#fff;opacity:0}.msg.new small{color:#fff}
`;
