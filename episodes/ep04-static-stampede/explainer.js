// EP04 closing card: triboelectric charge — rubbing moves electrons; charge pulls light bits, stronger when close
const minus = (x, y, id) => `<text id="${id}" x="${x}" y="${y}" font-size="40" fill="#FF4F81" text-anchor="middle">−</text>`;
export const explainer = {
  start: 58.4, title: 'HOW STATIC CHARGE WORKS', tagline: 'triboelectric charge', titleSize: 108,
  svg: `<text x="540" y="372" font-size="38" fill="#1C8F7A" text-anchor="middle">1 · RUB: electrons jump across</text>
    <rect x="200" y="410" width="440" height="44" rx="10" fill="#F1E3BD" stroke="#7A3B66" stroke-width="6"/><text x="665" y="442" font-size="30" fill="#7A3B66">ruler</text>
    <rect x="300" y="500" width="240" height="70" rx="14" fill="#FF8FB3" stroke="#7A3B66" stroke-width="6"/><text x="420" y="545" font-size="32" fill="#fff" text-anchor="middle">cloth</text>
    ${[0, 1, 2, 3].map((i) => minus(330 + i * 60, 490, 'g4e' + i)).join('')}
    <text x="540" y="665" font-size="38" fill="#1C8F7A" text-anchor="middle">2 · CHARGED RULER pulls light bits</text>
    <rect x="200" y="700" width="560" height="44" rx="10" fill="#F1E3BD" stroke="#7A3B66" stroke-width="6"/>${[0, 1, 2, 3, 4].map((i) => `<text x="${250 + i * 110}" y="735" font-size="40" fill="#FF4F81" text-anchor="middle">−</text>`).join('')}
    ${[0, 1, 2].map((i) => `<circle id="g4f${i}" cx="${300 + i * 150}" cy="960" r="20" fill="#C9A66B" stroke="#7A3B66" stroke-width="5"/>`).join('')}
    <text x="860" y="860" font-size="34" fill="#7A3B66" text-anchor="middle">closer =</text><text x="860" y="902" font-size="34" fill="#7A3B66" text-anchor="middle">stronger</text>`,
  anim(tl, t) { [0, 1, 2, 3].forEach((i) => tl.fromTo('#g4e' + i, { y: 0, opacity: 0 }, { y: -60, opacity: 1, duration: 0.5 }, t.N1 + 1 + 0.25 * i)); [0, 1, 2].forEach((i) => tl.to('#g4f' + i, { y: -150, duration: 1.0, ease: 'power2.in' }, t.N1 + 3.4 + 0.2 * i)); },
  rule: { lines: ['RUBBING MOVES ELECTRONS.', 'CHARGE PULLS LIGHT THINGS.'], nums: 'closer = stronger pull', note: 'more rubbing = more charge' },
  trick: ["Pip's trick: rub the ruler,", 'then hold it close.'],
};
