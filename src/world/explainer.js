// Closing "how it works" card shared by episodes. spec = { start, title, tagline, svg, anim?(tl, t, $), rule:{lines[], nums, note}, trick:[l1,l2], titleSize? }
// Narration lines n1,n2,n3 (story.json, explainer:true) drive the reveals: diagram at n1, rule at n2, takeaway at n3 (times come from build/timing.json).
const CSS = `.fin{position:absolute;inset:0;opacity:0}.fin svg{width:100%;height:100%;font-family:'Nunito',sans-serif;font-weight:900}.fin .ti{font-family:'Bebas Neue',sans-serif;letter-spacing:.06em}`;
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');
export function mountExplainer(spec, tl, timing, story) {
  document.head.appendChild(Object.assign(document.createElement('style'), { textContent: CSS }));
  const c = (y, size, fill, txt, id = '', extra = '') => `<text ${id ? `id="${id}" ` : ''}x="540" y="${y}" font-size="${size}" fill="${fill}" text-anchor="middle" ${extra}>${esc(txt)}</text>`;
  const r = spec.rule, rs = Math.min(58, Math.floor(840 / (Math.max(...spec.rule.lines.map((l) => l.length)) * 0.62))), ts = Math.min(spec.titleSize || 118, Math.floor(980 / (spec.title.length * 0.45))), foot = `EP. ${story.id.slice(2, 4)} · ${story.title.toUpperCase()} · PIP · THE BENCHLANDS`, fs = Math.min(30, Math.floor(930 / (foot.length * 0.62)));
  const html = `<svg viewBox="0 0 1080 1920"><rect width="1080" height="1920" fill="#FFF3D6"/><rect x="24" y="24" width="1032" height="1872" rx="48" fill="none" stroke="#7A3B66" stroke-width="8"/>
    <text class="ti" x="540" y="195" font-size="${ts}" fill="#7A3B66" text-anchor="middle">${esc(spec.title)}</text>${c(268, 44, '#1C8F7A', spec.tagline)}
    <g id="xd" opacity="0">${spec.svg}</g>
    <g id="xr" opacity="0"><rect x="90" y="1090" width="900" height="470" rx="36" fill="#FFF8E7" stroke="#7A3B66" stroke-width="6"/><text class="ti" x="540" y="1180" font-size="72" fill="#FF4F81" text-anchor="middle">THE RULE</text>
      ${r.lines.map((l, i) => c(1262 + i * 66, rs, '#7A3B66', l)).join('')}</g>
    <g id="xn" opacity="0">${c(1262 + r.lines.length * 66 + 20, 64, '#1C8F7A', r.nums)}</g><g id="xo" opacity="0">${c(1505, Math.min(42, Math.floor(860 / (r.note.length * 0.55))), '#7A3B66', r.note)}</g>
    <g id="xt" opacity="0">${spec.trick.map((l, i) => c(1650 + i * 66, 50, '#7A3B66', l)).join('')}</g>
    ${c(1830, fs, '#7A3B66', foot)}</svg>`;
  const el = Object.assign(document.createElement('div'), { className: 'fin', id: 'fin', innerHTML: html }); document.getElementById('ui').appendChild(el);
  const st = (id) => timing[id]?.start ?? story.lines.find((l) => l.id === id).t, N1 = st('n1'), N2 = st('n2'), N3 = st('n3'), t = { N1, N2, N3 };
  tl.to('#fin', { opacity: 1, duration: 0.5 }, N1 - 0.2).to('#xd', { opacity: 1, duration: 0.4 }, N1 + 0.3);
  if (spec.anim) spec.anim(tl, t);
  tl.to('#xr', { opacity: 1, duration: 0.3 }, N2 - 0.2).to('#xn', { opacity: 1, duration: 0.3 }, N2 + 1.4).to('#xo', { opacity: 1, duration: 0.3 }, N2 + 2.4).to('#xt', { opacity: 1, duration: 0.4 }, N3);
}
