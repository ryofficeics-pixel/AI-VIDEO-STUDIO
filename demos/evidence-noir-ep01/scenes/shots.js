// Episode script: one bag per shot, hard cuts between shots. *word* = accent.
export const BOX = { x: 190, y: 620, w: 700, h: 880 };
export const BAG = { ...BOX, fromX: -1100, rot0: -8, rot1: -3, at: 0.15, dur: 0.9 };
export const ZOOM = 1.1;
export const SHOTS = [
  { dur: 7, item: 'receipt', tag: 'A', lines: ['Struk ini dicetak\npukul *23.47*.'] },
  { dur: 11, item: 'watch', tag: 'B', lines: ['Jam tangan korban\nmati pukul *23.44*.', 'Korbannya tewas\n*3 menit* sebelumnya?'] },
  { dur: 4, item: 'title', lines: [] },
  { dur: 10, item: 'idcard', tag: 'C', lines: ['Korban: *Wongso*, 31.\nAkuntan.', 'Ditemukan di kantornya,\n*400 meter* dari kafe.'] },
  { dur: 11, item: 'phone', tag: 'D', lines: ['Pukul 23.39,\nsatu pesan masuk.', 'Dari *"N"*.\nTidak pernah dibalas.'] },
  { dur: 10, item: 'receipt', tag: 'A', lines: ['Pesanannya:\n*1 kopi hitam*.', 'Dibayar tunai.\nTanpa nama.'] },
  { dur: 11, item: 'doctor', tag: 'E', lines: ['Masalahnya, Wongso\npunya sakit jantung.', 'Dia *tidak pernah*\nminum kopi.'] },
  { dur: 8, item: 'back', tag: 'A', lines: ['Di balik struk,\nada tulisan tangan.'] },
  { dur: 9, item: 'crown', tag: 'B', lines: ['Kenop jamnya\n*ditarik keluar*.', 'Jarumnya bisa diputar\n*siapa saja*.'] },
  { dur: 6, item: 'newmsg', tag: 'D', msgAt: 2.6, lines: ['Lalu ponsel Wongso\nmenyala lagi.'] },
  { dur: 3, item: 'end', lines: [] },
];
export const timed = (shots = SHOTS) => { let t = 0; return shots.map((s) => { const o = { ...s, start: t, lineDur: s.lines.length ? (s.dur - 0.4) / s.lines.length : 0 }; t += s.dur; return o; }); };
