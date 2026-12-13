// EP10 closing card: arch compression — weight becomes a squeeze along the stones; the keystone locks the span
const CX = 540, CY = 930, RO = 350, RI = 240, N = 9, GAP = 0.012;
const P = (r, a) => `${(CX + r * Math.cos(a)).toFixed(1)},${(CY - r * Math.sin(a)).toFixed(1)}`;
const stones = Array.from({ length: N }, (_, i) => { const a0 = Math.PI - (i * Math.PI) / N - GAP, a1 = Math.PI - ((i + 1) * Math.PI) / N + GAP; return `<polygon id="g10s${i}" points="${P(RO, a0)} ${P(RO, a1)} ${P(RI, a1)} ${P(RI, a0)}" fill="${i === 4 ? '#F2C14E' : '#D9C7A0'}" stroke="#7A3B66" stroke-width="6" stroke-linejoin="round"/>`; }).join('');
export const explainer = {
  start: 58.4, title: 'HOW AN ARCH HOLDS', tagline: 'arch compression',
  svg: `<rect x="130" y="930" width="110" height="70" fill="#C9A66B" stroke="#7A3B66" stroke-width="6"/><rect x="840" y="930" width="110" height="70" fill="#C9A66B" stroke="#7A3B66" stroke-width="6"/>${stones}
    <g id="g10w">${[400, 540, 680].map((x) => `<path d="M${x} 410V520" stroke="#7A3B66" stroke-width="12" stroke-linecap="round"/><polygon points="${x - 22},514 ${x + 22},514 ${x},556" fill="#7A3B66"/>`).join('')}<text x="540" y="385" font-size="38" fill="#7A3B66" text-anchor="middle">WEIGHT</text></g>
    <g id="g10f"><path d="M250 880A290 290 0 0 1 400 680" fill="none" stroke="#FF4F81" stroke-width="10" stroke-linecap="round"/><polygon points="414,662 380,676 404,700" fill="#FF4F81"/><path d="M830 880A290 290 0 0 0 680 680" fill="none" stroke="#FF4F81" stroke-width="10" stroke-linecap="round"/><polygon points="666,662 700,676 676,700" fill="#FF4F81"/>
      <text x="540" y="780" font-size="40" fill="#FF4F81" text-anchor="middle">squeeze</text><text x="540" y="822" font-size="40" fill="#FF4F81" text-anchor="middle">along the stones</text></g>
    <text x="540" y="1040" font-size="36" fill="#7A3B66" text-anchor="middle">the keystone (gold) locks the span</text>`,
  anim(tl, t) { const o = [0, 8, 1, 7, 2, 6, 3, 5]; tl.set(['#g10w', '#g10f'], { opacity: 0 }, 0).set('#g10s4', { opacity: 0, y: -90 }, 0); o.forEach((i, k) => tl.fromTo(`#g10s${i}`, { opacity: 0 }, { opacity: 1, duration: 0.25 }, t.N1 + 0.6 + 0.25 * k)); tl.to('#g10s4', { opacity: 1, y: 0, duration: 0.5, ease: 'power2.in' }, t.N1 + 2.8).to('#g10w', { opacity: 1, duration: 0.3 }, t.N1 + 3.5).to('#g10f', { opacity: 1, duration: 0.3 }, t.N1 + 4.2); },
  rule: { lines: ['AN ARCH TURNS WEIGHT', 'INTO A SQUEEZE'], nums: 'every joint pressed tight', note: 'the keystone locks the span' },
  trick: ["Pip's trick: set the", 'keystone last.'],
};
