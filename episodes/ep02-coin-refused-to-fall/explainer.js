// EP02 closing card: gyroscopic precession (axis circles sideways under gravity's push; slower spin → faster wobble)
export const explainer = {
  start: 58.4, title: 'HOW A SPINNER STAYS UP', tagline: 'gyroscopic precession',
  svg: `<ellipse cx="540" cy="560" rx="190" ry="40" fill="none" stroke="#1C8F7A" stroke-width="6" stroke-dasharray="14 12"/>
    <rect x="200" y="906" width="680" height="16" rx="8" fill="#C9A66B"/>
    <g id="g2ax"><line x1="540" y1="900" x2="540" y2="570" stroke="#7A3B66" stroke-width="12" stroke-linecap="round"/>
      <ellipse cx="540" cy="560" rx="130" ry="36" fill="#F2C14E" stroke="#7A3B66" stroke-width="7"/><path d="M450 560a90 22 0 1 1 180 0" fill="none" stroke="#FF4F81" stroke-width="7" stroke-linecap="round"/><polygon points="622,548 646,568 614,572" fill="#FF4F81"/></g>
    <circle cx="540" cy="900" r="16" fill="#7A3B66"/>
    <text x="250" y="470" font-size="40" fill="#FF4F81">SPIN</text>
    <path d="M820 640v110" stroke="#7A3B66" stroke-width="12" stroke-linecap="round"/><polygon points="796,744 844,744 820,790" fill="#7A3B66"/><text x="820" y="620" font-size="36" fill="#7A3B66" text-anchor="middle">GRAVITY</text>
    <text x="540" y="990" font-size="40" fill="#1C8F7A" text-anchor="middle">the axis circles sideways: precession</text>`,
  anim(tl, t) { const A = 14; tl.set('#g2ax', { svgOrigin: '540 900', rotation: A }, 0).to('#g2ax', { svgOrigin: '540 900', rotation: '+=1', duration: 5, ease: (p) => A * (Math.cos(2 * Math.PI * 1.5 * p) - 1) }, t.N1 + 1.0); },
  rule: { lines: ['PUSH A SPINNER:', 'IT TURNS SIDEWAYS'], nums: 'slow spin = fast wobble', note: 'fast spin = steady stand' },
  trick: ["Pip's trick: keep the coin", 'spinning fast.'],
};
