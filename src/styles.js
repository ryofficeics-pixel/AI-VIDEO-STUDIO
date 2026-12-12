// Style presets: the director picks one per project (or overrides palette/fonts).
export const STYLES = {
  midnight: { bg: '#0b0d12', bg2: '#151a2b', ink: '#ffffff', accent: '#7c9cff', accent2: '#ff7ab8', muted: '#9aa3bd', display: 'Space Grotesk', body: 'Inter', weight: 700 },
  paper:    { bg: '#f5f1e8', bg2: '#e9e2d0', ink: '#1d1b16', accent: '#e4572e', accent2: '#2e86ab', muted: '#6d675a', display: 'Playfair Display', body: 'Inter', weight: 800 },
  aurora:   { bg: '#07141f', bg2: '#0e2a3a', ink: '#f2fbff', accent: '#4de8c2', accent2: '#8f7bff', muted: '#8fb0c2', display: 'Space Grotesk', body: 'Inter', weight: 700 },
  mono:     { bg: '#0a0a0a', bg2: '#1a1a1a', ink: '#f4f4f4', accent: '#c6ff3d', accent2: '#ffffff', muted: '#8a8a8a', display: 'JetBrains Mono', body: 'Inter', weight: 700 },
  sunset:   { bg: '#1a0f2e', bg2: '#3a1450', ink: '#fff6ee', accent: '#ffb347', accent2: '#ff5e7e', muted: '#c7a9d6', display: 'Space Grotesk', body: 'Inter', weight: 700 },
  neonpop:  { bg: '#0d0b2b', bg2: '#241a5e', ink: '#ffffff', accent: '#ffd23f', accent2: '#ff4d8d', muted: '#b9b4e8', cyan: '#3be8ff', display: 'Nunito', body: 'Nunito', weight: 900 },
};
export const FORMATS = { landscape: [1920, 1080], portrait: [1080, 1920], square: [1080, 1080] };
export const TRANSITIONS = ['push-left', 'blur', 'zoom', 'wipe-up', 'cover-right', 'whip-left', 'fade-up'];
