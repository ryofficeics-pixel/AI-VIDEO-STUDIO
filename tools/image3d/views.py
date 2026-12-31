#!/usr/bin/env python3
"""Cut the reference views out of their studio background; tie the face close-up to the full-body front.
Usage: views.py <spec.json> <front_image> <face_landmarker.task> <work_dir>"""
import json, os, sys
import cv2
import numpy as np
import mediapipe as mp
from mediapipe.tasks.python import BaseOptions, vision

spec = json.load(open(sys.argv[1])); W = sys.argv[4]; os.makedirs(W, exist_ok=True)
info = {}
for name, (src, crop) in spec["views"].items():
    img = cv2.imread(sys.argv[2] if src == "body_front" else os.path.join(spec["refs"], src))
    if crop:
        img = img[crop[1]:crop[3], crop[0]:crop[2]]
    H, Wd = img.shape[:2]
    if name != "face":
        mask = np.zeros((H, Wd), np.uint8)
        cv2.grabCut(img, mask, (4, 4, Wd - 8, H - 8), np.zeros((1, 65)), np.zeros((1, 65)), 8, cv2.GC_INIT_WITH_RECT)
        a = ((mask == 1) | (mask == 3)).astype(np.uint8)
        n, lab, st, _ = cv2.connectedComponentsWithStats(a)
        a = (lab == 1 + np.argmax(st[1:, 4])).astype(np.uint8)
        box = cv2.boundingRect(a)
        # bleed the character colours outwards so projection never picks up background grey
        a = cv2.erode(a, np.ones((3, 3), np.uint8))
        out = img.copy(); known = a.copy()
        for _ in range(30):
            grown = cv2.dilate(known, np.ones((3, 3), np.uint8))
            blur = cv2.blur(out.astype(np.float32) * known[..., None], (3, 3)) / np.maximum(cv2.blur(known.astype(np.float32), (3, 3)), 1e-6)[..., None]
            ring = (grown > 0) & (known == 0)
            out[ring] = blur[ring]; known = grown
        rows = [np.flatnonzero(r) for r in a]  # silhouette edges per image row, for alignment
        info[name] = {"box": box, "size": [Wd, H], "rows": [[int(r[0]), int(r[-1])] if len(r) else None for r in rows]}
    else:
        out = img
        info[name] = {"size": [Wd, H]}
    cv2.imwrite(os.path.join(W, name + ".png"), out)

det = vision.FaceLandmarker.create_from_options(vision.FaceLandmarkerOptions(base_options=BaseOptions(model_asset_path=sys.argv[3]), num_faces=1, min_face_detection_confidence=.2, min_face_presence_confidence=.2))


def lm(img):
    r = det.detect(mp.Image(image_format=mp.ImageFormat.SRGB, data=np.ascontiguousarray(img[..., ::-1])))
    return np.array([[p.x * img.shape[1], p.y * img.shape[0]] for p in r.face_landmarks[0]], np.float32)


front = cv2.imread(os.path.join(W, "front.png"))
hx, hy = spec["joints"]["head"]
x0, y0 = hx - 110, hy - 140
zoom = cv2.resize(front[y0:y0 + 220, x0:x0 + 220], None, fx=4, fy=4, interpolation=cv2.INTER_CUBIC)
a, b = lm(zoom) / 4 + [x0, y0], lm(cv2.imread(os.path.join(W, "face.png")))
M, _ = cv2.estimateAffine2D(a, b)
info["face"]["from_front"] = M.tolist()
info["face"]["oval_front"] = a[[10, 338, 297, 332, 284, 251, 389, 356, 454, 323, 361, 288, 397, 365, 379, 378, 400, 377, 152, 148, 176, 149, 150, 136, 172, 58, 132, 93, 234, 127, 162, 21, 54, 103, 67, 109]].tolist()
json.dump(info, open(os.path.join(W, "views.json"), "w"))
print({k: v.get("box") for k, v in info.items()})
