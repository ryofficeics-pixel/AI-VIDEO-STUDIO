// EP09 closing card: conservation of momentum — one ball in, one ball out (p before = p after)
const XS = [340, 440, 540, 640, 740], PY = 430, L = 300, R = 50;
const ball = (i) => `<g id="g9b${i}"><line x1="${XS[i]}" y1="${PY}" x2="${XS[i]}" y2="${PY + L}" stroke="#7A3B66" stroke-width="5"/><circle cx="${XS[i]}" cy="${PY + L + R}" r="${R}" fill="#C9D1D8" stroke="#7A3B66" stroke-width="7"/></g>`;
export const explainer = {
  start: 58.4, title: 'HOW A CRADLE PASSES MOTION', tagline: 'conservation of momentum', titleSize: 100,
  svg: `<rect x="270" y="410" width="540" height="24" rx="10" fill="#8B7B6B" stroke="#7A3B66" stroke-width="6"/>${[0, 1, 2, 3, 4].map(ball).join('')}
    <text id="g9p1" x="200" y="560" font-size="44" fill="#FF4F81" text-anchor="middle">p = m v</text><text id="g9p2" x="880" y="560" font-size="44" fill="#1C8F7A" text-anchor="middle">p = m v</text>
    <text x="540" y="1010" font-size="38" fill="#7A3B66" text-anchor="middle">1 ball in → 1 ball out</text>`,
  anim(tl, t) { const o = (i) => `${XS[i]} ${PY}`; tl.set('#g9b0', { svgOrigin: o(0), rotation: 30 }, 0).set('#g9b4', { svgOrigin: o(4), rotation: 0 }, 0).set(['#g9p1', '#g9p2'], { opacity: 0 }, 0)
    .to('#g9p1', { opacity: 1, duration: 0.3 }, t.N1 + 0.8).to('#g9b0', { svgOrigin: o(0), rotation: 0, duration: 0.7, ease: 'power2.in' }, t.N1 + 1.6)
    .to('#g9b4', { svgOrigin: o(4), rotation: -30, duration: 0.7, ease: 'power2.out' }, t.N1 + 2.3).to('#g9p2', { opacity: 1, duration: 0.3 }, t.N1 + 2.5); },
  rule: { lines: ['MOMENTUM IS PASSED ALONG', 'AND NEVER LOST'], nums: '1 ball in → 1 ball out', note: 'total p before = total p after' },
  trick: ["Pip's trick: release two,", 'get two back.'],
};
