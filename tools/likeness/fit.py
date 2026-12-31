#!/usr/bin/env python3
"""Step 2: fit MakeHuman face targets to the reference portrait (MediaPipe landmarks, bounded ridge least squares).
The detector runs on both the reference and our render, and only their DIFFERENCE is fitted, so its bias cancels.
Usage: fit.py <spec.json> <work_dir> <face_landmarker.task>   -> work_dir/weights.json (accumulates per iteration)"""
import json, os, sys
import numpy as np
import mediapipe as mp
from mediapipe.tasks.python import BaseOptions, vision
from scipy.optimize import lsq_linear

spec = json.load(open(sys.argv[1])); W = sys.argv[2]
det = vision.FaceLandmarker.create_from_options(vision.FaceLandmarkerOptions(base_options=BaseOptions(model_asset_path=sys.argv[3]), num_faces=1))


def landmarks(path):
    img = mp.Image.create_from_file(path)
    r = det.detect(img)
    if not r.face_landmarks:
        raise SystemExit(f"no face found in {path}")
    return np.array([[p.x * img.width, p.y * img.height, p.z * img.width] for p in r.face_landmarks[0]])


ref = landmarks(os.path.join(spec["refs"], "face.jpg"))
ren = landmarks(os.path.join(W, "neutral.png"))
base = np.load(os.path.join(W, "base.npz")); cam = json.load(open(os.path.join(W, "cam.json")))
M = np.array(cam["matrix"])
V = base["verts"] @ M[:3, :3].T + M[:3, 3]
D = base["deltas"] @ M[:3, :3].T
names = list(base["names"]); tris = base["tris"]
pxm = cam["size"] / cam["scale"]                                   # pixels per metre in the render
world = np.c_[(ren[:, 0] - cam["size"] / 2) / pxm, cam["center"][1] - (ren[:, 1] - cam["size"] / 2) / pxm]

# tie each render landmark to the front-most triangle under it (barycentric)
A = V[tris][:, :, [0, 2]]
e0, e1 = A[:, 1] - A[:, 0], A[:, 2] - A[:, 0]
den = e0[:, 0] * e1[:, 1] - e0[:, 1] * e1[:, 0]
ok = np.abs(den) > 1e-12
tie = {}
for i, p in enumerate(world[:468]):
    d = p - A[:, 0]
    b1 = np.where(ok, (d[:, 0] * e1[:, 1] - d[:, 1] * e1[:, 0]) / np.where(ok, den, 1), -1)
    b2 = np.where(ok, (e0[:, 0] * d[:, 1] - e0[:, 1] * d[:, 0]) / np.where(ok, den, 1), -1)
    hit = np.where((b1 >= -1e-4) & (b2 >= -1e-4) & (b1 + b2 <= 1.0001))[0]
    if len(hit):
        bary = np.c_[1 - b1[hit] - b2[hit], b1[hit], b2[hit]]
        depth = (V[tris[hit]][:, :, 1] * bary).sum(1)
        k = int(np.argmin(depth))
        tie[i] = (tris[hit][k], bary[k])
ids = np.array(sorted(tie))


def similarity(src, dst):
    a, b = src - src.mean(0), dst - dst.mean(0)
    U, sv, Vt = np.linalg.svd(a.T @ b)
    R = U @ Vt
    return (a @ R) * (sv.sum() / (a ** 2).sum()) + dst.mean(0)


want = similarity(ref[:468, :2], ren[:468, :2])                    # reference shape in render pixel space
diff = (want - ren[:468, :2])[ids] / pxm
zdiff = (similarity(ref[:468], ren[:468])[:, 2] - ren[:468, 2])[ids] / pxm
target = np.concatenate([diff[:, 0], -diff[:, 1], zdiff * .25])    # x, z, weak depth (y)

J = np.zeros((len(ids) * 3, len(names)))
for row, i in enumerate(ids):
    t, bary = tie[i]
    d = (D[:, t, :] * bary[None, :, None]).sum(1)
    J[row], J[len(ids) + row], J[2 * len(ids) + row] = d[:, 0], d[:, 2], d[:, 1] * .25

path = os.path.join(W, "weights.json")
prev = json.load(open(path)) if os.path.exists(path) else {}
old = np.array([prev.get(n, 0.0) for n in names])
lam = .010
A_ = np.vstack([J, lam * np.eye(len(names))])
b_ = np.concatenate([target, -lam * old])                          # ridge on the total weight
sol = lsq_linear(A_, b_, bounds=(-old, 1.0 - old), max_iter=60).x
new = np.clip(old + sol, 0, 1)
json.dump({n: round(float(v), 4) for n, v in zip(names, new) if v > .005}, open(path, "w"), indent=0)
print(f"landmarks tied {len(ids)}; shape error before {np.sqrt((diff ** 2).sum(1).mean()) * 1000:.2f} mm; predicted after {np.sqrt(((target - J @ sol)[:2 * len(ids)].reshape(2, -1) ** 2).sum(0).mean()) * 1000:.2f} mm; active {(new > .02).sum()}")
