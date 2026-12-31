#!/usr/bin/env python3
"""Step 1 (bpy): MakeHuman base mesh + every face target delta -> npz, plus an orthographic front render of the head
with the px<->world mapping, so image landmarks can be tied to mesh triangles.
Usage: base.py <spec.json> <out_dir> [weights.json]  (weights = fitted face targets to apply before export/render)"""
import glob, json, math, os, sys
import numpy as np
import bpy, addon_utils

bpy.ops.wm.read_factory_settings(use_empty=True)
addon_utils.enable("bl_ext.user_default.mpfb", default_set=True)
import bl_ext.user_default.mpfb as mpfb
from bl_ext.user_default.mpfb.services.humanservice import HumanService
from bl_ext.user_default.mpfb.services.targetservice import TargetService

spec = json.load(open(sys.argv[1])); out = sys.argv[2]; os.makedirs(out, exist_ok=True)
info = TargetService.get_default_macro_info_dict(); info.update(spec["macro"]); info["race"] = spec["race"]
body = HumanService.create_human(macro_detail_dict=info)
me = body.data
nv = len(me.vertices)


def coords(block):
    a = np.empty(nv * 3, np.float32); block.data.foreach_get("co", a); return a.reshape(nv, 3)


keys = me.shape_keys.key_blocks
base = coords(keys[0]).copy()
mixed = base.copy()
for k in keys[1:]:
    mixed += (coords(k) - base) * k.value

gi = body.vertex_groups["body"].index
inbody = np.array([any(g.group == gi and g.weight > .5 for g in v.groups) for v in me.vertices])
tris, tuv = [], []
uv = me.uv_layers.active.data
for p in me.polygons:
    vs, ls = list(p.vertices), list(p.loop_indices)
    if not inbody[vs].all():
        continue
    for i in range(1, len(vs) - 1):
        tris.append([vs[0], vs[i], vs[i + 1]]); tuv.append([uv[ls[0]].uv[:], uv[ls[i]].uv[:], uv[ls[i + 1]].uv[:]])

T = os.path.join(os.path.dirname(mpfb.__file__), "data", "targets")
names, deltas = [], []
for cat in ("head", "nose", "mouth", "chin", "cheek", "eyes", "eyebrows", "forehead", "ears", "neck"):
    for path in sorted(glob.glob(os.path.join(T, cat, "*.target*"))):
        n = os.path.basename(path).split(".")[0]
        sk = TargetService.load_target(body, path, weight=0.0, name=n)
        d = coords(sk) - base
        if np.abs(d).max() > 1e-5:
            names.append(os.path.relpath(path, T)); deltas.append(d.astype(np.float32))
        body.shape_key_remove(sk)

if len(sys.argv) > 3:  # apply the fit, then rig the fitted shape
    fit = json.load(open(sys.argv[3]))
    for n, d in zip(names, deltas):
        if fit.get(n, 0):
            mixed = mixed + d * fit[n]
rig = HumanService.add_builtin_rig(body, "default")
bpy.context.view_layer.update()
bones = {b.name: [list(rig.matrix_world @ b.head_local), list(rig.matrix_world @ b.tail_local)] for b in rig.data.bones}
vg = {g.index: g.name for g in body.vertex_groups if g.name in bones}
weights = [{vg[g.group]: round(g.weight, 4) for g in v.groups if g.group in vg and g.weight > .001} for v in me.vertices]
np.savez_compressed(os.path.join(out, "base.npz"), verts=mixed, tris=np.array(tris), tuv=np.array(tuv, np.float32), names=np.array(names), deltas=np.array(deltas))
json.dump({"bones": bones, "weights": weights}, open(os.path.join(out, "rig.json"), "w"))

# orthographic front head render for landmark detection
world = np.array([list(body.matrix_world @ __import__("mathutils").Vector(v)) for v in mixed])
head = np.array(bones["head"][0])
center = (0.0, float(head[2]) + .055)
scale = .42
mesh = bpy.data.meshes.new("face"); mesh.from_pydata(world.tolist(), [], tris); 
for p in mesh.polygons:
    p.use_smooth = True
m = bpy.data.materials.new("skin"); b = m.node_tree.nodes["Principled BSDF"]
b.inputs["Base Color"].default_value = (.45, .25, .17, 1); b.inputs["Roughness"].default_value = .6
mesh.materials.append(m)
for o in list(bpy.context.scene.collection.all_objects):
    o.hide_render = True
face = bpy.data.objects.new("face", mesh); bpy.context.scene.collection.objects.link(face)
for side in (-1, 1):  # eyeballs, so the detector sees eyes
    ex = bones["eye.L" if side > 0 else "eye.R"][0]
    for r, col, dy in ((.0125, (.6, .6, .58, 1), 0.0), (.0056, (.03, .015, .008, 1), -.0113)):
        bpy.ops.mesh.primitive_uv_sphere_add(radius=r, location=(ex[0], ex[1] + dy, ex[2]))
        em = bpy.data.materials.new("e"); em.node_tree.nodes["Principled BSDF"].inputs["Base Color"].default_value = col
        bpy.context.object.data.materials.append(em)
sc = bpy.context.scene
cam = bpy.data.objects.new("c", bpy.data.cameras.new("c")); sc.collection.objects.link(cam); sc.camera = cam
cam.data.type = "ORTHO"; cam.data.ortho_scale = scale
cam.location = (center[0], -3, center[1]); cam.rotation_euler = (math.radians(90), 0, 0)
sun = bpy.data.objects.new("s", bpy.data.lights.new("s", "SUN")); sc.collection.objects.link(sun)
sun.data.energy = 2.6; sun.data.angle = 1.0; sun.rotation_euler = (math.radians(55), 0, math.radians(18))
sc.world = bpy.data.worlds.new("w"); sc.world.node_tree.nodes["Background"].inputs[0].default_value = (.22, .22, .23, 1)
sc.render.engine = "CYCLES"; sc.cycles.samples = 16; sc.cycles.use_denoising = True
sc.render.resolution_x = sc.render.resolution_y = 1024
sc.view_settings.view_transform = "Standard"
sc.render.filepath = os.path.join(out, "neutral.png")
bpy.ops.render.render(write_still=True)
mw = np.array(body.matrix_world)
json.dump({"center": center, "scale": scale, "size": 1024, "matrix": mw.tolist(), "eyes": [bones["eye.L"][0], bones["eye.R"][0]]}, open(os.path.join(out, "cam.json"), "w"))
print("targets", len(names), "tris", len(tris))
