"""Build one character into out/<id>/<id>.blend (textures packed) and .glb."""
import json, os, time
import bpy
import numpy as np
import canon
import hood
import rig_and_face as R
import wardrobe as W
from common import OUT


def _hoods(cid, ch, meshes, rig):
    d = ch["data"]
    if "silhouette_episodes" not in d:
        return []
    return [hood.add(cid, meshes, rig, d["wardrobe"]["raincoat_hooded"])]


def build(cid, cfg, out=OUT):
    t0 = time.time()
    bpy.ops.wm.read_factory_settings(use_empty=True)
    ch = cfg["characters"][cid]
    if canon.available(cid):                                     # photo-derived mesh, UVs and textures
        meshes, rig, height = canon.build_parts(cid, ch)
        meshes += _hoods(cid, ch, meshes, rig)
        for o in meshes:
            R.normalise_weights(o, rig)
        return _save(cid, ch, meshes, rig, height, out, t0, {"blender": bpy.app.version_string, "source": "approved"})
    versions = {"blender": bpy.app.version_string, "mpfb": R.enable()}
    body, parts, rig, info = R.build_human(cid, ch, cfg["shared"])
    J = info["joints"]
    R.skin_parts(parts, rig)
    R.attach(body, rig)
    W.paint_skin(cid, ch, body, J)
    W.surface_materials(cid, ch, parts)
    W.clear_face(parts["hair"], J)
    clothes, hidden = W.dress(cid, ch, body, rig, J)
    cloud = np.concatenate([R.mesh_co(o.data) for o in [body, *clothes]])
    props = W.props(cid, ch, cloud, rig, J)
    W.strip_body(body, hidden)
    meshes = [body, *parts.values(), *clothes, *props]
    meshes += _hoods(cid, ch, meshes, rig)
    for o in meshes:
        R.normalise_weights(o, rig)
    return _save(cid, ch, meshes, rig, info["height_m"], out, t0, versions)


def _save(cid, ch, meshes, rig, height, out, t0, versions):
    col = bpy.data.collections.new(cid)
    bpy.context.scene.collection.children.link(col)
    for o in [rig, *meshes]:
        for c in list(o.users_collection):
            c.objects.unlink(o)
        col.objects.link(o)
    for o in list(bpy.data.objects):
        if o.name not in col.objects:
            bpy.data.objects.remove(o)
    bpy.data.orphans_purge(do_recursive=True)
    rig["kb_id"] = cid
    rig["kb_height_m"] = height
    rig["kb_hunch_deg"] = 0 if canon.available(cid) else ch["look"].get("hunch", 0)

    folder = os.path.join(out, cid)
    os.makedirs(folder, exist_ok=True)
    blend = os.path.join(folder, f"{cid}.blend")
    bpy.ops.wm.save_as_mainfile(filepath=blend, compress=True)
    meta = {"id": cid, **versions, "build_seconds": round(time.time() - t0, 1), "height_cm": ch["data"]["height_cm"],
            "blend_bytes": os.path.getsize(blend)}
    write_meta(folder, meta)
    return blend


def write_meta(folder, update):
    p = os.path.join(folder, "build.json")
    meta = json.load(open(p)) if os.path.exists(p) and "id" not in update else {}
    meta.update(update)
    with open(p, "w") as f:
        json.dump(meta, f, indent=1)
