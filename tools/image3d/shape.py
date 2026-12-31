#!/usr/bin/env python3
"""Canon 2D image -> 3D mesh with TripoSG (MIT), CPU. The flashvdm folder and RMBG are deliberately not used.
Usage: shape.py <triposg_repo> <weights_dir> <image> <out.glb> [steps]"""
import os, sys, time
import cv2
import numpy as np
import torch
import trimesh
from PIL import Image

sys.path.insert(0, sys.argv[1])
from triposg.pipelines.pipeline_triposg import TripoSGPipeline
from triposg.inference_utils import hierarchical_extract_geometry

img = cv2.imread(sys.argv[3]); H, W = img.shape[:2]
mask = np.zeros((H, W), np.uint8)  # flat studio background -> grabCut
cv2.grabCut(img, mask, (int(W * .08), int(H * .03), int(W * .84), int(H * .94)), np.zeros((1, 65)), np.zeros((1, 65)), 8, cv2.GC_INIT_WITH_RECT)
alpha = ((mask == 1) | (mask == 3)).astype(np.uint8)
n, lab, st, _ = cv2.connectedComponentsWithStats(alpha)
alpha = (lab == 1 + np.argmax(st[1:, 4])).astype(np.float32)
x, y, w, h = cv2.boundingRect(alpha.astype(np.uint8))
side = int(max(w, h) * 1.2)
canvas = np.full((side, side, 3), 255, np.uint8)
a = alpha[y:y + h, x:x + w, None]
ox, oy = (side - w) // 2, (side - h) // 2
canvas[oy:oy + h, ox:ox + w] = (img[y:y + h, x:x + w] * a + 255 * (1 - a)).astype(np.uint8)
cv2.imwrite(sys.argv[4] + ".input.png", canvas)

torch.set_num_threads(4)
t0 = time.time()
pipe = TripoSGPipeline.from_pretrained(sys.argv[2], torch_dtype=torch.float32)
print("loaded", round(time.time() - t0), "s", flush=True)


steps = int(sys.argv[5]) if len(sys.argv) > 5 else 30


def tick(p, i, t, kw):
    print("step", i, round(time.time() - t0), "s", flush=True)
    if i == steps - 1:  # keep the expensive result before decoding
        torch.save(kw["latents"], sys.argv[4] + ".latents.pt")
    return {}


def decode(latents):
    def field(x):
        return torch.cat([pipe.vae.decode(latents, sampled_points=c).sample for c in x.split(40000, dim=1)], dim=1)
    with torch.no_grad():
        v, f = hierarchical_extract_geometry(field, torch.device("cpu"), bounds=(-1.005,) * 3 + (1.005,) * 3,
                                             dense_octree_depth=7, hierarchical_octree_depth=8)[0]
    return trimesh.Trimesh(v, f)


if os.path.exists(sys.argv[4] + ".latents.pt"):
    latents = torch.load(sys.argv[4] + ".latents.pt")
else:
    stop = {}

    class Stop(Exception):
        pass

    def tick_stop(p, i, t, kw):
        tick(p, i, t, kw)
        if i == steps - 1:
            stop["x"] = kw["latents"]
            raise Stop
        return {}

    try:
        pipe(image=Image.fromarray(canvas[..., ::-1]), generator=torch.Generator().manual_seed(42),
             num_inference_steps=steps, guidance_scale=7.0, callback_on_step_end=tick_stop)
    except Stop:
        pass
    latents = stop["x"]
mesh = decode(latents)
print("faces", len(mesh.faces), flush=True)
mesh.export(sys.argv[4])
print("done", round(time.time() - t0), "s")
