// EP08 closing card: magnetic field lines — filings align like compasses along the field, N → S
const bez = (p, t) => { const u = 1 - t; return [u ** 3 * p[0][0] + 3 * u * u * t * p[1][0] + 3 * u * t * t * p[2][0] + t ** 3 * p[3][0], u ** 3 * p[0][1] + 3 * u * u * t * p[1][1] + 3 * u * t * t * p[2][1] + t ** 3 * p[3][1]]; };
const dbez = (p, t) => { const u = 1 - t; return [3 * u * u * (p[1][0] - p[0][0]) + 6 * u * t * (p[2][0] - p[1][0]) + 3 * t * t * (p[3][0] - p[2][0]), 3 * u * u * (p[1][1] - p[0][1]) + 6 * u * t * (p[2][1] - p[1][1]) + 3 * t * t * (p[3][1] - p[2][1])]; };
const CY = 690, curves = []; for (const sg of [-1, 1]) for (const k of [1, 2, 3]) curves.push([[410, CY + sg * (6 + 10 * (k - 1))], [410 - 70 * k, CY + sg * (125 * k)], [670 + 70 * k, CY + sg * (125 * k)], [670, CY + sg * (6 + 10 * (k - 1))]]);
const fil = curves.flatMap((c, ci) => [0.12, 0.25, 0.38, 0.5, 0.62, 0.75, 0.88].map((t, i) => { const [x, y] = bez(c, t), [dx, dy] = dbez(c, t), a = Math.atan2(dy, dx) * 57.2958; return `<line class="g8f" x1="-15" y1="0" x2="15" y2="0" stroke="#4A4A4A" stroke-width="6" stroke-linecap="round" transform="translate(${x.toFixed(1)},${y.toFixed(1)}) rotate(${a.toFixed(1)})"/>`; })).join('');
export const explainer = {
  start: 58.4, title: 'HOW IRON DUST SHOWS A FIELD', tagline: 'magnetic field lines', titleSize: 96,
  svg: `<g id="g8f">${fil}</g><g id="g8l">${curves.map((c) => `<path d="M${c[0]} C${c[1]} ${c[2]} ${c[3]}" pathLength="1" fill="none" stroke="#1C8F7A" stroke-width="5" stroke-dasharray="1" stroke-dashoffset="1" class="g8c"/>`).join('')}</g>
    <rect x="410" y="655" width="130" height="70" rx="10" fill="#FF4F81" stroke="#7A3B66" stroke-width="7"/><rect x="540" y="655" width="130" height="70" rx="10" fill="#4A90E2" stroke="#7A3B66" stroke-width="7"/>
    <text x="475" y="705" font-size="44" fill="#fff" text-anchor="middle">N</text><text x="605" y="705" font-size="44" fill="#fff" text-anchor="middle">S</text>
    <text x="540" y="1010" font-size="38" fill="#1C8F7A" text-anchor="middle">each filing is a tiny compass</text>`,
  anim(tl, t) { tl.set('#g8f', { opacity: 0 }, 0).to('#g8f', { opacity: 1, duration: 0.8 }, t.N1 + 1.0).to('.g8c', { strokeDashoffset: 0, duration: 1.6, ease: 'none', stagger: 0.12 }, t.N1 + 2.6); },
  rule: { lines: ['IRON DUST LINES UP WITH', 'THE INVISIBLE FIELD'], nums: 'lines run from N to S', note: 'field lines never cross' },
  trick: ["Pip's trick: walk along", 'a field line.'],
};
