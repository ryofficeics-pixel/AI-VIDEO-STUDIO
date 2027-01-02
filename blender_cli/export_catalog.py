"""GLB export (skin + morph targets + PBR) and the character registry read by tools/scene3d/actor.py."""
import hashlib, json, os, time
import bpy
from common import Fail, REGISTRY, REPO


def bake_atlas(cid, size=2048):
    """Bake the projected photos into one atlas, in memory only (the .blend keeps the approved UVs)."""
    o = bpy.data.objects[f"{cid}_body"]
    mat = o.data.materials[0]; nt = mat.node_tree
    bsdf = next(n for n in nt.nodes if n.type == "BSDF_PRINCIPLED")
    colour = bsdf.inputs["Base Color"].links[0].from_socket
    atlas = o.data.uv_layers.new(name="atlas")
    o.data.uv_layers.active = atlas
    bpy.ops.object.select_all(action="DESELECT"); o.hide_set(False); o.select_set(True); bpy.context.view_layer.objects.active = o
    bpy.ops.object.mode_set(mode="EDIT"); bpy.ops.mesh.select_all(action="SELECT")
    bpy.ops.uv.smart_project(angle_limit=1.15, island_margin=.002); bpy.ops.object.mode_set(mode="OBJECT")
    img = bpy.data.images.new(f"{cid}_atlas", size, size)
    emit = nt.nodes.new("ShaderNodeEmission"); nt.links.new(colour, emit.inputs["Color"])
    out = next(n for n in nt.nodes if n.type == "OUTPUT_MATERIAL")
    nt.links.new(emit.outputs[0], out.inputs["Surface"])
    target = nt.nodes.new("ShaderNodeTexImage"); target.image = img; nt.nodes.active = target
    sc = bpy.context.scene; sc.render.engine = "CYCLES"; sc.cycles.samples = 1
    bpy.ops.object.bake(type="EMIT", margin=8)
    img.pack()
    flat = bpy.data.materials.new(f"{cid}__canon_atlas"); flat.use_nodes = True
    b = flat.node_tree.nodes["Principled BSDF"]; b.inputs["Roughness"].default_value = .7
    t = flat.node_tree.nodes.new("ShaderNodeTexImage"); t.image = img
    flat.node_tree.links.new(t.outputs["Color"], b.inputs["Base Color"])
    o.data.materials[0] = flat
    for name in [u.name for u in o.data.uv_layers if u.name != "atlas"]:
        o.data.uv_layers.remove(o.data.uv_layers[name])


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
        if any(o.get("kb_source") == "approved" for o in bpy.data.objects):
            bake_atlas(cid)                                      # glTF cannot hold the 4-photo node blend
        res = bpy.ops.export_scene.gltf(filepath=glb, export_format="GLB", export_def_bones=True, export_morph=True,
                                        export_skins=True, export_animations=False, export_apply=False, export_yup=True,
                                        use_renderable=True)  # a raised hood stays out unless shown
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
