---
tags: [rules]
---
# Production rules (owner) — Kantong Bukti
Wajib untuk semua pengembangan. Bila bentrok dengan permintaan terbaru owner, permintaan terbaru menang; perbarui file ini.

## Karakter (canon)
- Gambar 2D karakter = canon. Wajah, rambut, pakaian, aksesori tidak boleh diubah.
- Karakter harus 3D (Blender), punya rig, bisa bergerak, di environment 3D. Bukan puppet 2D.
- Pakai gambar referensi dari owner. Satu folder per karakter; jangan tertukar.
- Karakter yang sudah disetujui tidak dibuat ulang; hanya diperbaiki.

## Visual
- Tidak boleh ada error visual. Clipping dilarang.
- Semua gerak patuh hukum fisika: kaki tidak selip, tangan benar-benar memegang benda.
- Cek otomatis (`CHECK=1`, lihat `demos/kb-teaser3d/scene.py`) + lihat still di momen kontak sebelum dikirim.
- Tiru referensi render sedetail mungkin.
- Wajah: transisi tekstur halus, tanpa noda/sambungan; dicek unlit (tekstur) dan lit (lampu) terpisah.
- Lampu: key, fill, rim. Lampu atas tidak boleh membuat garis bayangan keras di wajah.
- Kulit dan kain beda roughness.

## Cerita
- "Kantong Bukti" = cerita utama repo, berdiri sendiri. Nama: Wongso Pratama.
- Season 1: 30 episode; season 2: 40 episode. Episode 90 detik.
- Pahit-manis, realistis, hooking tanpa mempermainkan penonton.
- Tidak boleh ada error logika atau kontinuitas.
- Teaser: fokus interaksi karakter; tanpa insert foto bukti.

## Suara
- Natural, tidak kaku. Ekspresi mengikuti tanda baca naskah.
- Hanya lisensi gratis yang boleh dimonetisasi. Umumkan bahwa suara = AI.
- Kirim sampel untuk disetujui sebelum dipakai.
- Dipakai: Supertonic 3, Bram = M2, Dimas = M4 (owner 2026-12-31; VoxCPM2 ditolak: jelek).

## Platform
- Gratis (tanpa API/GPU/VPS/langganan berbayar). Owner bekerja hanya dari HP, tanpa komputer render.
- Optimasi render tidak boleh menurunkan kualitas; klaim kecepatan harus dari benchmark.

## Proses
- Commit dan push ke `main`.
- Sampel/review dulu, lanjut setelah disetujui. Laporkan progres.
- Revisi saat ini (2026-12-31): render ulang still saja.
- Superpowers (rencana), Ponytail (kode ramping), anti-slop (audit UI).
- Dokumentasikan; perbarui `CHANGELOG.md` dan `PROGRESS.md`. Jangan klaim yang belum diuji.
- Setiap video selesai dikirim beserta caption TikTok dan cover (owner).
- Jangan commit video, kecuali diminta owner (mis. `series/kantong-bukti/releases/`).
