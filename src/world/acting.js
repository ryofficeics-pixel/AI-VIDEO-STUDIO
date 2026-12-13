// Pip acting table: maps a path state {mode, ph, p, pu, c...} to a rig pose. Shared by all episodes. Add modes here, never inline in an episode.
import { resetPose, idle, walk, wave, crouchSquash, agile, ease } from './anim.js';
const S = ease.smooth, cl = ease.clamp01, seg = (t, a, b) => cl((t - a) / (b - a));
export function actPip(pip, st, t) {
  resetPose(pip);
  const m = st.mode;
  if (m === 'runscared') { walk(pip, st.ph, 1.15, 1.1); pip.updateFace({ lookX: 0, glow: 1.2 }); }
  else if (m === 'flop') { pip.armL.rotation.z = 2.0; pip.armR.rotation.z = -2.0; pip.legL.rotation.x = -0.8; pip.legR.rotation.x = -0.4; pip.updateFace({ glow: 1.6, tipColor: '#FFFFFF' }); }
  else if (m === 'tugidle') { idle(pip, t); pip.armL.rotation.x = -0.9; pip.armR.rotation.x = -0.9; }
  else if (m === 'pull') { pip.armL.rotation.set(-1.0, 0, 0.1); pip.armR.rotation.set(-1.0, 0, -0.1); pip.legL.rotation.x = 0.3; pip.legR.rotation.x = -0.3; pip.torso.rotation.x = -0.2 * st.p; pip.updateFace({ glow: 0.9 }); }
  else if (m === 'tired') { idle(pip, t); pip.head.rotation.x = 0.25; pip.updateFace({ glow: 0.3, tipColor: '#FF8A5C' }); }
  else if (m === 'startled') { idle(pip, t); pip.head.rotation.x = -0.25; pip.updateFace({ lookY: 1, glow: 1.2 }); }
  else if (m === 'walk' || m === 'walkback') { walk(pip, st.ph, 1, 0.5); }
  else if (m === 'push') { pip.armL.rotation.set(-1.4, 0, 0.1); pip.armR.rotation.set(-1.4, 0, -0.1); pip.torso.rotation.x = 0.25 + 0.08 * (st.pu || 0); pip.legL.rotation.x = 0.5; pip.legR.rotation.x = -0.4; pip.updateFace({ glow: 0.9 }); }
  else if (m === 'look') { idle(pip, t); pip.head.rotation.y = Math.sin((t - 14) * 2.2) * 0.7; pip.updateFace({ lookX: Math.sin((t - 14) * 2.2) }); }
  else if (m === 'idea') { const u = seg(t, 16.4, 17.2); pip.armR.rotation.z = -2.6 * Math.sin(u * 3.14); pip.updateFace({ glow: 2, tipColor: '#FFFFFF' }); if (u > 0.4) pip.updateFace({ tipColor: '#FFE27A' }); }
  else if (m === 'jump') { pip.legL.rotation.x = -0.9; pip.legR.rotation.x = 0.8; pip.armL.rotation.z = 2.4; pip.armR.rotation.z = -2.4; pip.updateFace({ glow: 1.3 }); }
  else if (m === 'crouch') { crouchSquash(pip, st.c ? 1.2 : 0.3); pip.armL.rotation.set(0.4, 0, 0.3); pip.armR.rotation.set(0.4, 0, -0.3); pip.updateFace({ glow: 1 }); }
  else if (m === 'land') { crouchSquash(pip, 0.9); pip.armL.rotation.z = 1.4; pip.armR.rotation.z = -1.4; pip.updateFace({ glow: 1.5 }); }
  else if (m === 'lookdown') { idle(pip, t); pip.head.rotation.x = 0.5; pip.updateFace({ lookY: -1 }); }
  else if (m === 'sit') { crouchSquash(pip, 1.4); pip.legL.rotation.x = -1.4; pip.legR.rotation.x = -1.4; pip.head.rotation.x = 0.35; pip.updateFace({ glow: 0.2, tipColor: '#7FA8FF' }); idle(pip, t); }
  else if (m === 'lookside') { crouchSquash(pip, 1.4); pip.legL.rotation.x = -1.4; pip.legR.rotation.x = -1.4; pip.head.rotation.y = -0.8 * S(seg(t, 29, 30)); pip.updateFace({ lookX: -1, glow: 0.5 }); }
  else if (m === 'dance') { wave(pip, t); pip.armL.rotation.z = 2.4 - Math.sin(t * 9) * 0.35; pip.updateFace({ glow: 1.8, tipColor: '#C77DFF' }); }
  else if (m === 'run') { walk(pip, st.ph, 1.15, 1.2); pip.updateFace({ glow: 1.2 }); }
  else if (m === 'hide') { crouchSquash(pip, 1.5); pip.armL.rotation.set(-2.6, 0, 0.6); pip.armR.rotation.set(-2.6, 0, -0.6); pip.head.rotation.x = 0.5; pip.updateFace({ eyeOpen: 0.4, glow: 0.4 }); }
  else if (m === 'lookup') { idle(pip, t); pip.head.rotation.x = -0.5; pip.updateFace({ lookY: 1, glow: 0.6 + (t > 56.4 ? 1 : 0) }); }
  else if (m === 'cheer') { pip.armL.rotation.z = 2.6; pip.armR.rotation.z = -2.6; pip.updateFace({ glow: 2, tipColor: '#FF8FB0' }); }
  else if (m === 'idle2') { idle(pip, t); pip.updateFace({ glow: 1.2 }); }
  else if (m === 'duck') { crouchSquash(pip, 1.6); pip.armL.rotation.set(-2.8, 0, 0.7); pip.armR.rotation.set(-2.8, 0, -0.7); pip.updateFace({ eyeOpen: 0.3 }); }
  else idle(pip, t);
  agile(pip, st, t);
}
