"""GLB export (skin + morph targets + PBR) and the character registry read by tools/scene3d/actor.py."""
import hashlib, json, os, time
import bpy
from common import Fail, REGISTRY, REPO


def export(cid, folder, fmt):
    blend = os.path.join(folder, f"{cid}.blend")
    if not os.path.exists(blend):
        raise Fail(f"{cid}: not built. Run: build --char {cid}")
    t0 = time.time()
    bpy.ops.wm.open_mainfile(filepath=blend)
    if fmt in ("blend", "both"):
        bpy.ops.file.pack_all()
        bpy.ops.wm.save_mainfile(compress=True)
    if fmt in ("glb", "both"):
        glb = os.path.join(folder, f"{cid}.glb")
        res = bpy.ops.export_scene.gltf(filepath=glb, export_format="GLB", export_def_bones=True, export_morph=True,
                                        export_skins=True, export_animations=False, export_apply=False, export_yup=True)
        if "FINISHED" not in res or not os.path.exists(glb):
            raise Fail(f"{cid}: GLB export failed")
    p = os.path.join(folder, "build.json")
    meta = json.load(open(p)) if os.path.exists(p) else {}
    meta["export_seconds"] = round(time.time() - t0, 1)
    json.dump(meta, open(p, "w"), indent=1)


def sync(cfg, out):
    reg = {"schema": 1, "characters": {}}
    for cid, ch in cfg["characters"].items():
        folder = os.path.join(out, cid)
        blend = os.path.join(folder, f"{cid}.blend")
        v = os.path.join(folder, f"validation_{cid}.json")
        status = json.load(open(v))["status"] if os.path.exists(v) else "NOT_VALIDATED"
        entry = {"name": ch["data"]["name"], "height_cm": ch["data"]["height_cm"], "collection": cid, "loader": "rigify",
                 "blend": os.path.relpath(blend, REPO).replace(os.sep, "/"), "status": status, "built": os.path.exists(blend)}
        if os.path.exists(blend):
            entry["sha256"] = hashlib.sha256(open(blend, "rb").read()).hexdigest()
        if "silhouette_episodes" in ch["data"]:
            entry["silhouette_episodes"] = ch["data"]["silhouette_episodes"]
        reg["characters"][cid] = entry
    os.makedirs(os.path.dirname(REGISTRY), exist_ok=True)
    with open(REGISTRY, "w", encoding="utf-8", newline="\n") as f:
        json.dump(reg, f, indent=1)
    return REGISTRY
