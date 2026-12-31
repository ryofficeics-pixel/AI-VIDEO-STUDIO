# Aset visual Kantong Bukti
Crop/cutout dari paket referensi render milik pemilik repo (buatan generator gambar; **cek lisensi komersial generatornya sebelum monetisasi**).
Perbaikan lokal: jarum jam digambar ulang tepat 23.44, kenop ditarik keluar, placeholder teks struk dan ponsel dihapus.

`plates/` = hasil Blender Cycles. Buat ulang:
```
node demos/evidence-noir-ep01/cycles/textures.js
python3 -m venv .venv-blender && .venv-blender/bin/pip install bpy==5.1.2
.venv-blender/bin/python demos/evidence-noir-ep01/cycles/plates.py
```
