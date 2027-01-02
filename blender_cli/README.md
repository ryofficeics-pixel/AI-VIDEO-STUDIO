# kb_blender_cli — karakter 3D KANTONG BUKTI

## Jalankan (Windows, CMD)
```bat
git clone -b feature/kb-blender-cli https://github.com/ryofficeics-pixel/AI-VIDEO-STUDIO.git
cd AI-VIDEO-STUDIO\blender_cli
RUN_KB_CLI.bat
```
Bram saja (model approved, tanpa internet, tanpa MPFB2): `2` → `7`.
Enam karakter lain: `6` (setup) → `1` (doctor) → `3` → `4`.

## Model per karakter
| id | sumber |
|---|---|
| bram_santosa, dimas | model approved |
| sari | model repo (belum disetujui; `validate` FAIL: tangan menyatu dengan apron) |
| wongso_pratama, nadya_larasati, hendra_wijaya, dr_ratna | MPFB2 generik (bukan canon) |

## Model lokal dari gambar 2D (GPU NVIDIA)
`RUN_LOCAL_3D.bat` (atau `py -3.11 local3d.py setup` lalu `make --char all`): wongso, nadya, hendra, ratna, sari. Unduhan beberapa GB ke `local/`. Hasil untuk dicek: `out/CEK_CLAUDE.png` (dibanding Bram approved) + `out/CEK_CLAUDE.txt`. Belum diuji di Windows/GPU.

## Siluet Nadya
`py -3.11 kb_cli.py render --mode turnaround --char nadya_larasati --silhouette` -> `renders/sil_*.png` (tudung naik, wajah gelap).

## Bram = model approved
- Mesh, UV, tekstur, bobot badan dari `series/kantong-bukti/characters/BRAM/model/bram.blend` (disalin ke `canon/bram_santosa.npz`).
- Baru: rig Rigify + jari, viseme/ekspresi dicampur dari shape key approved (Smile/Frown ditambah gerak sudut bibir).
- Model approved berubah? Developer: `python export_canon.py <bram.blend> canon/bram_santosa.npz` (bpy 5.x).
- Batas: jari sebagian menyatu (gerak per jari kurang rapi), baju menyatu dengan badan (angkat lengan tinggi merusak jaket).

Perintah langsung: `RUN_KB_CLI.bat <perintah>`
```bat
RUN_KB_CLI.bat doctor
RUN_KB_CLI.bat build --char bram_santosa --preset master
RUN_KB_CLI.bat validate --char all
RUN_KB_CLI.bat render --char bram_santosa --mode closeup_face
RUN_KB_CLI.bat render --char all --mode lineup
RUN_KB_CLI.bat export --char all --format both
RUN_KB_CLI.bat sync-catalog
```
- `--mode`: `turnaround|closeup_face|closeup_hand|lineup`; tambahan `--uv-checker`, `--silhouette` (Nadya Ep. 1–8)
- Output: `blender_cli/out/<id>/` (tidak di-commit). Ganti dengan `--out`/`--dir`.
- Exit code: `0` lulus, `1` ada karakter gagal, `2` error lingkungan/argumen.

## Syarat
- Blender 4.2 LTS+ (Rigify bawaan), MPFB2 2.0.18+ (GPL-3.0), aset MakeHuman CC0: system assets, faceunits01, visemes02.
- Tanpa MPFB2/aset: perintah berhenti dengan pesan jelas. Tidak ada fallback mesh.
- `KB_BLENDER` = path `blender.exe` bila tidak terdeteksi.

## Pakai di scene
`tools/scene3d/kb_actor.py` → `load("bram_santosa", pos, yaw)`; membaca `catalog/characters_registry.json`.
