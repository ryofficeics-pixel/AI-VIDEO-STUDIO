# 2D canon -> 3D rigged (Bram)
1. `shape.py` TripoSG (MIT) image -> mesh, CPU ±35 mnt. Jangan pakai `triposg/flashvdm` (lisensi Tencent) / RMBG (non-komersial). Patch CPU: `inference_utils.py` cuda -> device, float16 -> float32.
2. `views.py <spec> <front> <face_landmarker.task> <work>`
3. `build.py <spec> <shape.glb> <work> <out.blend>` tekstur proyeksi + rig 17 tulang.
4. `preview.py <blend> <prefix>`

Deps: torch CPU, diffusers==0.34.0, transformers<5, bpy, mediapipe, opencv. Belum ada: rig mulut/mata/jari.
