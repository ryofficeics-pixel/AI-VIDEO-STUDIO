#!/usr/bin/env python3
"""2D canon -> rigged 3D on this PC: TripoSG (NVIDIA GPU) shape, photo-projected UVs, Rigify rig, validate, render.
  py -3.11 local3d.py setup                      (once: venv, TripoSG, weights; several GB)
  py -3.11 local3d.py make --char <id|all>       (all = every character without an approved model)"""
import argparse, json, os, subprocess, sys, time
import common

HERE = common.HERE
REPO = os.path.dirname(HERE)
TOOLS = os.path.join(REPO, "tools", "image3d")
LOCAL = os.path.join(HERE, "local")                              # everything downloaded or generated; not committed
VENV = os.path.join(LOCAL, "venv")
PY = os.path.join(VENV, "Scripts", "python.exe") if os.name == "nt" else os.path.join(VENV, "bin", "python")
TRIPOSG = os.path.join(LOCAL, "TripoSG")
WEIGHTS = os.path.join(LOCAL, "weights")
TASK = os.path.join(LOCAL, "face_landmarker.task")
COMMIT = "a2fce33522cebc080247ad35ab811aeeedc19581"
TORCH_INDEX = "https://download.pytorch.org/whl/cu124"
PACKAGES = ["diffusers==0.34.0", "transformers<5", "huggingface_hub", "einops", "omegaconf", "scikit-image", "scipy",
            "trimesh", "jaxtyping", "typeguard", "peft", "mediapipe", "opencv-python", "numpy"]
TASK_URL = "https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/latest/face_landmarker.task"
NEW = {"wongso_pratama": "WONGSO_PRATAMA", "nadya_larasati": "NADYA_LARASATI", "hendra_wijaya": "HENDRA_WIJAYA",
       "dr_ratna": "DR_RATNA", "sari": "SARI"}


def run(step, cmd, **kw):
    print(f"--- {step}", flush=True)
    t = time.time()
    if subprocess.run(cmd, **kw).returncode:
        raise common.Fail(f"{step} failed (see the log above)")
    print(f"--- {step}: ok, {time.time() - t:.0f} s", flush=True)


def setup():
    if not (3, 10) <= sys.version_info[:2] <= (3, 12):
        raise common.Fail("run setup with Python 3.10-3.12:  winget install Python.Python.3.11  then  py -3.11 local3d.py setup")
    os.makedirs(LOCAL, exist_ok=True)
    if not os.path.exists(PY):
        run("create venv", [sys.executable, "-m", "venv", VENV])
    run("install torch (CUDA)", [PY, "-m", "pip", "install", "torch", "torchvision", "--index-url", TORCH_INDEX])
    run("install packages", [PY, "-m", "pip", "install", *PACKAGES])
    if not os.path.exists(os.path.join(TRIPOSG, "triposg")):
        run("clone TripoSG", ["git", "clone", "https://github.com/VAST-AI-Research/TripoSG.git", TRIPOSG])
    run("pin TripoSG", ["git", "-C", TRIPOSG, "checkout", "--quiet", COMMIT])
    run("download weights", [PY, "-c", "import sys; from huggingface_hub import snapshot_download; "
                             "snapshot_download('VAST-AI/TripoSG', local_dir=sys.argv[1])", WEIGHTS])
    run("download face landmarker", [PY, "-c", "import sys, urllib.request; urllib.request.urlretrieve(sys.argv[1], sys.argv[2])", TASK_URL, TASK])
    run("check GPU", [PY, "-c", "import torch, sys; ok = torch.cuda.is_available(); "
                      "print(torch.cuda.get_device_name(0) if ok else 'NO CUDA GPU'); sys.exit(0 if ok else 1)"])


def make(cid):
    d = os.path.join(REPO, "series", "kantong-bukti", "characters", NEW[cid])
    work = os.path.join(LOCAL, "work", cid)
    os.makedirs(work, exist_ok=True)
    glb, blend = os.path.join(work, "shape.glb"), os.path.join(work, "source.blend")
    npz = os.path.join(HERE, "canon", f"{cid}.npz")
    blender = [common.find_blender(), "-b", "--python-exit-code", "1", "--python", os.path.join(HERE, "bpy_run.py"), "--"]
    run(f"{cid} views", [PY, os.path.join(TOOLS, "views.py"), os.path.join(d, "spec.json"), TASK, work])
    if not os.path.exists(glb):                                  # delete shape.glb to regenerate it
        run(f"{cid} 3D shape (TripoSG)", [PY, os.path.join(TOOLS, "shape.py"), TRIPOSG, WEIGHTS, os.path.join(d, "front.jpg"), glb])
    run(f"{cid} UV, texture, face keys", [*blender, os.path.join(TOOLS, "build.py"), os.path.join(d, "spec.json"), glb, work, blend])
    run(f"{cid} pack for kb_cli", [*blender, os.path.join(HERE, "export_canon.py"), blend, npz])
    cli = [sys.executable, os.path.join(HERE, "kb_cli.py")]
    run(f"{cid} rig", [*cli, "build", "--char", cid])
    print("--- validate", flush=True)
    bad = subprocess.run([*cli, "validate", "--char", cid]).returncode
    for mode in ("turnaround", "closeup_face"):
        run(f"{cid} {mode} render", [*cli, "render", "--mode", mode, "--char", cid])
    if cid == "nadya_larasati":
        run(f"{cid} silhouette render", [*cli, "render", "--mode", "turnaround", "--char", cid, "--silhouette"])
    return not bad


def reference():
    """The approved model every new one is compared against."""
    cli = [sys.executable, os.path.join(HERE, "kb_cli.py")]
    run("approved Bram: build", [*cli, "build", "--char", "bram_santosa"])
    for mode in ("turnaround", "closeup_face"):
        run(f"approved Bram: {mode} render", [*cli, "render", "--mode", mode, "--char", "bram_santosa"])


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("cmd", choices=["setup", "make"])
    ap.add_argument("--char", default="all")
    a = ap.parse_args()
    if a.cmd == "setup":
        setup()
        return 0
    if a.char != "all" and a.char not in NEW:
        raise common.Fail(f"--char must be all or one of {', '.join(NEW)}")
    if not os.path.exists(PY) or not os.path.exists(TASK):
        raise common.Fail("run setup first:  py -3.11 local3d.py setup")
    result = {}
    ids = list(NEW) if a.char == "all" else [a.char]
    reference()
    for cid in ids:
        try:
            result[cid] = "PASS" if make(cid) else "validation FAIL"
        except common.Fail as e:
            result[cid] = f"ERROR {e}"
    out = common.OUT
    sheet, report = os.path.join(out, "CEK_CLAUDE.png"), os.path.join(out, "CEK_CLAUDE.txt")
    run("comparison sheet", [PY, os.path.join(HERE, "compare.py"), out, sheet, "bram_santosa", *ids])
    text = "".join(f"{cid:16} {r}\n" for cid, r in result.items())
    with open(report, "w") as f:
        f.write(text)
    print(text + f"\nKirim ke Claude: {sheet}  dan  {report}")
    return 0 if all(r == "PASS" for r in result.values()) else 1


if __name__ == "__main__":
    try:
        sys.exit(main())
    except common.Fail as e:
        print("ERROR", e)
        sys.exit(1)
