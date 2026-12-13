// EP06 closing card: rotational inertia — mass far from the axle resists spin-up: a = g·sinθ/(1+k), solid k=½, hollow k=1 → distances 1 : 0.75
const D = [0.925, 0.38], NU = [0.38, -0.925], R = 46, LANE = [0, 130], DIST = [520, 390];
const ctr = (lane, s) => [150 + D[0] * s + NU[0] * R, 470 + LANE[lane] + D[1] * s + NU[1] * R];
export const explainer = {
  start: 58.4, title: 'WHY THE HOLLOW ROLL LOSES', tagline: 'rotational inertia', titleSize: 104,
  svg: [0, 1].map((l) => `<line x1="150" y1="${470 + LANE[l]}" x2="930" y2="${470 + LANE[l] + 0.38 / 0.925 * 780}" stroke="#C9A66B" stroke-width="12" stroke-linecap="round"/>`).join('') + `
    <g id="g6s0"><g id="g6r0"><circle r="${R}" fill="#8B7B6B" stroke="#7A3B66" stroke-width="6"/><line x1="0" y1="0" x2="${R - 6}" y2="0" stroke="#fff" stroke-width="6"/></g></g>
    <g id="g6s1"><g id="g6r1"><circle r="${R - 8}" fill="none" stroke="#FF8FB3" stroke-width="16"/><circle r="${R}" fill="none" stroke="#7A3B66" stroke-width="5"/><line x1="0" y1="0" x2="${R - 6}" y2="0" stroke="#7A3B66" stroke-width="6"/></g></g>
    <text x="940" y="750" font-size="36" fill="#7A3B66" text-anchor="end">SOLID</text><text x="940" y="885" font-size="36" fill="#FF4F81" text-anchor="end">HOLLOW</text>
    <text x="540" y="1000" font-size="38" fill="#7A3B66" text-anchor="middle">same slope · same start · solid arrives first</text>`,
  anim(tl, t) { [0, 1].forEach((l) => { const [x0, y0] = ctr(l, 40); tl.set(`#g6s${l}`, { x: x0, y: y0 }, 0).set(`#g6r${l}`, { transformOrigin: '0 0' }, 0).to(`#g6s${l}`, { x: x0 + D[0] * DIST[l], y: y0 + D[1] * DIST[l], duration: 3.2, ease: 'power2.in' }, t.N1 + 1.0).to(`#g6r${l}`, { rotation: (DIST[l] / R) * 57.2958, duration: 3.2, ease: 'power2.in', transformOrigin: '0 0' }, t.N1 + 1.0); }); },
  rule: { lines: ['MASS FAR FROM THE AXLE', 'IS HARDER TO SPIN UP'], nums: 'solid wins the race', note: 'a = g sinθ ÷ (1 + k) · solid k=½ · hollow k=1' },
  trick: ["Pip's trick: keep the weight", 'near the middle.'],
};
