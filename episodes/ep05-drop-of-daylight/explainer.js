// EP05 closing card: refraction — light bends toward the normal entering water; a curved drop focuses it (f = R/(n-1))
const ray = (id, d) => `<path id="${id}" d="${d}" pathLength="1" fill="none" stroke="#F2A900" stroke-width="9" stroke-linecap="round" stroke-linejoin="round" stroke-dasharray="1" stroke-dashoffset="1"/>`;
export const explainer = {
  start: 58.4, title: 'HOW A DROP BENDS LIGHT', tagline: 'refraction', titleSize: 108,
  svg: `<path d="M340 700Q340 540 540 540Q740 540 740 700Z" fill="#9ED0FF" fill-opacity=".55" stroke="#7A3B66" stroke-width="7"/>
    <rect x="200" y="700" width="680" height="16" rx="8" fill="#C9A66B"/>
    ${ray('g5a', 'M440 380V566L540 880')}${ray('g5b', 'M540 380V540L540 880')}${ray('g5c', 'M640 380V566L540 880')}
    <circle id="g5f" cx="540" cy="880" r="30" fill="#FFE27A" stroke="#F2A900" stroke-width="7" opacity="0"/>
    <text x="250" y="450" font-size="38" fill="#7A3B66">AIR</text><text x="770" y="640" font-size="36" fill="#7A3B66">WATER DROP</text>
    <text x="700" y="900" font-size="40" fill="#1C8F7A">FOCUS</text>
    <text x="540" y="1000" font-size="38" fill="#7A3B66" text-anchor="middle">bends toward the normal in water</text>`,
  anim(tl, t) { ['g5a', 'g5b', 'g5c'].forEach((id, i) => tl.to('#' + id, { strokeDashoffset: 0, duration: 1.6, ease: 'none' }, t.N1 + 1.0 + 0.15 * i)); tl.to('#g5f', { opacity: 1, duration: 0.3 }, t.N1 + 2.8); },
  rule: { lines: ['LIGHT BENDS INTO WATER.', 'A CURVED DROP FOCUSES IT.'], nums: 'bright spot = focus', note: 'focus distance f = R ÷ (n − 1)' },
  trick: ["Pip's trick: use the drop", 'as a tiny lens.'],
};
