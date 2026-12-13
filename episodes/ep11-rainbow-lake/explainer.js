// EP11 closing card: density layering — liquids stack by density; an object floats where its density matches (cap 1.05 → 0.95)
const LY = [['OIL', 0.9, '#E8D44D', 430, 570], ['WATER', 1.0, '#3A8DDE', 570, 710], ['SYRUP', 1.2, '#B3202A', 710, 850], ['HONEY', 1.4, '#D98E04', 850, 990]];
export const explainer = {
  start: 58.4, title: 'HOW LIQUIDS LAYER', tagline: 'density layering',
  svg: `<path d="M340 400V990a30 30 0 0 0 30 30H710a30 30 0 0 0 30-30V400" fill="none" stroke="#7A3B66" stroke-width="8"/>
    ${LY.map(([n, d, c, y0, y1]) => `<rect x="346" y="${y0}" width="388" height="${y1 - y0}" fill="${c}" fill-opacity=".8"/><text x="270" y="${(y0 + y1) / 2 + 12}" font-size="34" fill="#7A3B66" text-anchor="end">${n}</text><text x="810" y="${(y0 + y1) / 2 + 12}" font-size="34" fill="#7A3B66">ρ ${d.toFixed(1)}</text>`).join('')}
    <g id="g11c"><ellipse cx="540" cy="0" rx="62" ry="22" fill="#FFF8E7" stroke="#7A3B66" stroke-width="6"/></g>
    <text id="g11a" x="540" y="395" font-size="36" fill="#7A3B66" text-anchor="middle" opacity="0">cap ρ 1.05 → rests between water and syrup</text>
    <text id="g11b" x="540" y="395" font-size="36" fill="#1C8F7A" text-anchor="middle" opacity="0">drop the ballast: ρ 0.95 → rises to the oil</text>`,
  anim(tl, t) { tl.set('#g11c', { y: 435 }, 0).to('#g11c', { y: 695, duration: 1.4, ease: 'power2.inOut' }, t.N1 + 1.0).to('#g11a', { opacity: 1, duration: 0.3 }, t.N1 + 2.0).to('#g11a', { opacity: 0, duration: 0.2 }, t.N1 + 3.9).to('#g11c', { y: 566, duration: 1.2, ease: 'power2.inOut' }, t.N1 + 4.0).to('#g11b', { opacity: 1, duration: 0.3 }, t.N1 + 4.4); },
  rule: { lines: ['LIQUIDS STACK BY DENSITY;', 'THINGS FLOAT AT A MATCH'], nums: 'lighter than liquid = rises', note: 'density ρ = mass ÷ volume' },
  trick: ["Pip's trick: drop the ballast", 'to rise a layer.'],
};
