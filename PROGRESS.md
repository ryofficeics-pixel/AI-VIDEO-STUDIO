# Progress
## Done
- Bram, Dimas: 3D + rig + ekspresi; teaser 3D 15 dtk v1.
- Perbaikan wajah: noda tekstur, garis bayangan, rahang/bentuk bibir.
- Optimasi render: 12 sampel (-37%), cache hash, auto-GPU, workflow GitHub Actions (terbukti: teaser draft 360 frame ±4 menit).
- Eps 1 3D (90 dtk): disetujui owner 2026-12-31 (render GitHub run 52970919770). Video: draft release `video-kb-eps1` (20,8 MB). Upload Drive otomatis belum ada (konektor maks ±7 MB).
## Pending
- Suara lebih natural (sampel untuk disetujui).
- Hendra, Nadya (shape diproses); Sari, Dr Ratna, Wongso.
- Jari (finger bones).
- render.yml: video jadi juga dilampirkan ke draft release `video-<episode>`.
- Upload Drive kualitas penuh: workflow `drive` siap, menunggu 4 secret dari owner (docs/DRIVE_UPLOAD.md). Belum diuji ke Google asli.
- Eps 2: disetujui owner (2027-01-01); video di draft release `video-kb-eps2`.
- Eps 3: naskah disetujui. Model 3D Sari jadi, menunggu persetujuan pratinjau + pilihan suara. Belum: set Night Owl Cafe, scene.py, cards.json.

## kb_blender_cli (2027-01-02, branch `feature/kb-blender-cli`)
Tested: Linux, Blender 4.2.23 LTS, MPFB2 2.0.18, 4 CPU. **Windows and GPU not tested.**
Commands run: `doctor`, `install-assets` (clean profile), `build --char all`, `validate --char all` (7 PASS), `export --char all --format both`, `render` (turnaround, closeup_face, closeup_hand, lineup, `--uv-checker`, `--silhouette`), `sync-catalog`, `kb_actor` smoke test, `npm test` 8/8.

| id | tris | build s | .blend MB | .glb MB |
|---|---|---|---|---|
| bram_santosa | 42988 | 4.0 | 11.4 | 12.8 |
| dimas | 41270 | 3.4 | 10.9 | 12.2 |
| dr_ratna | 42894 | 3.7 | 11.9 | 13.4 |
| hendra_wijaya | 46658 | 3.6 | 11.7 | 13.2 |
| nadya_larasati | 49252 | 3.5 | 10.6 | 12.1 |
| sari | 44556 | 3.6 | 11.5 | 13.0 |
| wongso_pratama | 42353 | 3.5 | 10.9 | 12.4 |

Determinism: two Bram builds give identical vertex positions (MPFB version).
Update: `bram_santosa` = approved model on Rigify (96k tris, .blend 12.4 MB, .glb 10.4 MB, no MPFB needed); its row above is superseded. Faces-generic risk applies to the other six only.
Open risks: faces generic (not canon likeness); clothes/shoes simple; cloth not simulated (possible intersections in strong poses, coat tails stretch when legs bend); extreme-pose gate measures edge stretch only, not self-intersection; GLB drops procedural bump/roughness; teeth look large on `A`.
