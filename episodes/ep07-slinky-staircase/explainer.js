// EP07 closing card: wave propagation — the pulse travels, each bead only moves up and down in place
const XS = Array.from({ length: 13 }, (_, i) => 150 + i * 65), A = 90, W = 300;
const y = (x, c, b) => b - (Math.abs(x - c) < W / 2 ? A * Math.cos(Math.PI * (x - c) / W) ** 2 : 0);
const row = (id, c, b, lbl) => `<g id="${id}"><polyline points="${XS.map((x) => `${x},${y(x, c, b).toFixed(1)}`).join(' ')}" fill="none" stroke="#C9A66B" stroke-width="8" stroke-linejoin="round"/>${XS.map((x, i) => `<circle cx="${x}" cy="${y(x, c, b).toFixed(1)}" r="14" fill="${i === 6 ? '#FF4F81' : '#F2C14E'}" stroke="#7A3B66" stroke-width="5"/>`).join('')}<text x="100" y="${b + 8}" font-size="34" fill="#7A3B66" text-anchor="middle">${lbl}</text></g>`;
export const explainer = {
  start: 58.4, title: 'HOW A WAVE TRAVELS', tagline: 'wave propagation',
  svg: `${row('g7a', 270, 560, 't₁')}${row('g7b', 540, 740, 't₂')}${row('g7c', 810, 920, 't₃')}
    <g id="g7v"><path d="M540 450V980" stroke="#FF4F81" stroke-width="5" stroke-dasharray="10 10"/><text x="540" y="1015" font-size="36" fill="#FF4F81" text-anchor="middle">this bead only bobs up and down</text></g>
    <g id="g7w"><path d="M180 350h260" stroke="#1C8F7A" stroke-width="10" stroke-linecap="round"/><polygon points="436,326 436,374 480,350" fill="#1C8F7A"/><text x="520" y="362" font-size="38" fill="#1C8F7A">the pulse moves</text></g>`,
  anim(tl, t) { tl.set(['#g7a', '#g7b', '#g7c', '#g7v', '#g7w'], { opacity: 0 }, 0).to('#g7a', { opacity: 1, duration: 0.3 }, t.N1 + 0.8).to('#g7b', { opacity: 1, duration: 0.3 }, t.N1 + 1.8).to('#g7c', { opacity: 1, duration: 0.3 }, t.N1 + 2.8).to('#g7w', { opacity: 1, duration: 0.3 }, t.N1 + 3.3).to('#g7v', { opacity: 1, duration: 0.3 }, t.N1 + 4.0); },
  rule: { lines: ['THE WAVE TRAVELS ALONG,', 'EACH BEAD JUST BOBS'], nums: 'energy moves, matter stays', note: 'wave speed is set by the spring' },
  trick: ["Pip's trick: hop bead to bead", 'with the pulse.'],
};
