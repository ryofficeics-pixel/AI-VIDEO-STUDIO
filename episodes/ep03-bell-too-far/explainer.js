// EP03 closing card: resonance — pushes at the natural rhythm add up; off-beat pushes cancel
const bars = (x0, hs, id, col) => hs.map((h, i) => `<rect id="${id}${i}" x="${x0 + i * 78}" y="${900 - h}" width="54" height="${h}" rx="8" fill="${col}" stroke="#7A3B66" stroke-width="5"/>`).join('');
const IN = [40, 90, 160, 250, 360], OUT = [40, 70, 30, 55, 35];
export const explainer = {
  start: 60.0, title: 'HOW RESONANCE WORKS', tagline: 'push at the natural rhythm',
  svg: `<rect x="110" y="900" width="800" height="14" rx="7" fill="#C9A66B"/>
    <text x="300" y="400" font-size="44" fill="#1C8F7A" text-anchor="middle">IN RHYTHM</text><text x="740" y="400" font-size="44" fill="#FF4F81" text-anchor="middle">OFF BEAT</text>
    ${bars(130, IN, 'g3a', '#1C8F7A')}${bars(560, OUT, 'g3b', '#FF8FB3')}
    <text x="540" y="985" font-size="38" fill="#7A3B66" text-anchor="middle">swing size after each push</text>`,
  anim(tl, t) { const f = (id, x, i) => tl.fromTo(`#${id}${i}`, { scaleY: 0, svgOrigin: `${x} 900` }, { scaleY: 1, svgOrigin: `${x} 900`, duration: 0.35 }, t.N1 + 1.2 + 0.4 * i); IN.forEach((_, i) => { f('g3a', 130 + i * 78 + 27, i); f('g3b', 560 + i * 78 + 27, i); }); },
  rule: { lines: ['PUSH IN TIME:', 'SMALL PUSHES ADD UP'], nums: 'off beat = they cancel', note: 'the natural rhythm = resonance' },
  trick: ["Pip's trick: pull in time", 'with the swing.'],
};
