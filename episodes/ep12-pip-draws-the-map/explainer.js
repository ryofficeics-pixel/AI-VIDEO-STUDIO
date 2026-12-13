// EP12 closing card: coordinate mapping — plot each clue where it was found; the dots become a route
const PTS = Array.from({ length: 10 }, (_, k) => { const r = 380 - 24 * k, a = 0.9 * k; return [540 + r * Math.cos(a), 690 + r * 0.9 * Math.sin(a)]; });
export const explainer = {
  start: 58.4, title: 'HOW A MAP IS MADE', tagline: 'coordinate mapping',
  svg: `${[1, 2, 3, 4, 5].map((i) => `<line x1="${90 + i * 150}" y1="330" x2="${90 + i * 150}" y2="1050" stroke="#E6D3A8" stroke-width="3"/>`).join('')}${[1, 2, 3, 4].map((i) => `<line x1="90" y1="${330 + i * 144}" x2="990" y2="${330 + i * 144}" stroke="#E6D3A8" stroke-width="3"/>`).join('')}
    <polyline id="g12p" points="${PTS.map((p) => p.map((v) => v.toFixed(1)).join(',')).join(' ')}" pathLength="1" fill="none" stroke="#FF4F81" stroke-width="8" stroke-linejoin="round" stroke-linecap="round" stroke-dasharray="1" stroke-dashoffset="1"/>
    ${PTS.map((p, i) => `<g class="g12d"><circle cx="${p[0].toFixed(1)}" cy="${p[1].toFixed(1)}" r="26" fill="#F2C14E" stroke="#7A3B66" stroke-width="6"/><text x="${p[0].toFixed(1)}" y="${(p[1] + 12).toFixed(1)}" font-size="32" fill="#7A3B66" text-anchor="middle">${i + 1}</text></g>`).join('')}
    <g id="g12x"><path d="M510 660l60 60M570 660l-60 60" stroke="#1C8F7A" stroke-width="14" stroke-linecap="round"/></g>`,
  anim(tl, t) { tl.set('#g12x', { opacity: 0 }, 0).fromTo('.g12d', { opacity: 0 }, { opacity: 1, duration: 0.2, stagger: 0.28 }, t.N1 + 0.8).to('#g12p', { strokeDashoffset: 0, duration: 2.0, ease: 'none' }, t.N1 + 3.6).to('#g12x', { opacity: 1, duration: 0.3 }, t.N1 + 5.5); },
  rule: { lines: ['PLOT EACH CLUE WHERE', 'YOU FOUND IT'], nums: 'dots + a line = a map', note: 'follow the line to the goal' },
  trick: ["Pip's trick: draw it as", 'you walk it.'],
};
