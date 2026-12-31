#!/usr/bin/env python3
"""TripoSG mesh -> textured (projected canon photos) and rigged character .blend (bpy).
Usage: build.py <spec.json> <shape.glb> <work_dir from views.py> <out.blend>"""
import json, math, os, sys
import bpy
import bmesh
import numpy as np
from mathutils import Vector

spec = json.load(open(sys.argv[1])); glb, W, out = sys.argv[2], sys.argv[3], os.path.abspath(sys.argv[4])
info = json.load(open(os.path.join(W, "views.json")))
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=glb)
o = [x for x in bpy.data.objects if x.type == "MESH"][0]
bpy.context.view_layer.objects.active = o; o.select_set(True)
bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
for other in list(bpy.data.objects):
    if other is not o:
        bpy.data.objects.remove(other)
o.name = "body"; me = o.data

# clean marching-cubes output, keep the largest shell, decimate
bm = bmesh.new(); bm.from_mesh(me)
bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-5)
seen, shells = set(), []
for v in bm.verts:
    if v not in seen:
        shell, stack = [], [v]; seen.add(v)
        while stack:
            a = stack.pop(); shell.append(a)
            for e in a.link_edges:
                b = e.other_vert(a)
                if b not in seen:
                    seen.add(b); stack.append(b)
        shells.append(shell)
shells.sort(key=len, reverse=True)
bmesh.ops.delete(bm, geom=[v for s in shells[1:] for v in s], context="VERTS")
bm.to_mesh(me); bm.free()
mod = o.modifiers.new("d", "DECIMATE"); mod.ratio = min(1.0, 70000 / len(me.polygons))
bpy.ops.object.modifier_apply(modifier=mod.name)

co = np.array([v.co for v in me.vertices])
co[:, 2] -= co[:, 2].min()
co *= spec["height"] / co[:, 2].max()
co[:, 0] -= (co[:, 0].max() + co[:, 0].min()) / 2
co[:, 1] -= np.median(co[:, 1])
me.vertices.foreach_set("co", co.ravel()); me.update()
for p in me.polygons:
    p.use_smooth = True
normals = np.array([v.normal for v in me.vertices])
xmin, xmax, H = co[:, 0].min(), co[:, 0].max(), spec["height"]

fx, fy, fw, fh = info["front"]["box"]
scale = fh / H                       # front-image pixels per metre
midx = fx + fw / 2


def to_front(x, z):                  # world -> front image pixels
    return midx + (x - (xmin + xmax) / 2) * fw / (xmax - xmin), fy + (H - z) * scale


def from_front(px, py):
    return (px - midx) * (xmax - xmin) / fw + (xmin + xmax) / 2, H - (py - fy) / scale


def smooth(a, b, v):
    u = np.clip((v - a) / (b - a), 0, 1)
    return u * u * (3 - 2 * u)


x, y, z = co.T
# skeleton from joint positions marked on the front photo; depth = middle of the mesh there
J = {}
for name, (px, py) in spec["joints"].items():
    jx, jz = from_front(px, py)
    near = co[(np.abs(x - jx) < .035) & (np.abs(z - jz) < .035)]
    J[name] = Vector((jx, float((near[:, 1].max() + near[:, 1].min()) / 2) if len(near) else 0.0, jz))
arm = bpy.data.armatures.new("rig"); rig = bpy.data.objects.new("rig", arm)
bpy.context.scene.collection.objects.link(rig)
bpy.context.view_layer.objects.active = rig
bpy.ops.object.mode_set(mode="EDIT")


def bone(name, a, b, parent=None, connect=False):
    e = arm.edit_bones.new(name); e.head, e.tail = J[a], J[b]
    if parent:
        e.parent = arm.edit_bones[parent]; e.use_connect = connect


bone("spine", "hips", "spine"); bone("chest", "spine", "chest", "spine", True)
bone("chest2", "chest", "neck", "chest", True); bone("neck", "neck", "head", "chest2", True)
bone("head", "head", "top", "neck", True)
for s in "LR":
    bone(f"upperarm.{s}", f"shoulder.{s}", f"elbow.{s}", "chest2")
    bone(f"forearm.{s}", f"elbow.{s}", f"wrist.{s}", f"upperarm.{s}", True)
    bone(f"hand.{s}", f"wrist.{s}", f"tip.{s}", f"forearm.{s}", True)
    bone(f"thigh.{s}", f"hip.{s}", f"knee.{s}")
    arm.edit_bones[f"thigh.{s}"].parent = arm.edit_bones["spine"]
    bone(f"shin.{s}", f"knee.{s}", f"ankle.{s}", f"thigh.{s}", True)
    bone(f"foot.{s}", f"ankle.{s}", f"toe.{s}", f"shin.{s}", True)
bpy.ops.object.mode_set(mode="OBJECT")
o.select_set(True); rig.select_set(True)
bpy.ops.object.parent_set(type="ARMATURE_AUTO")
uv, weight = {}, {}
x, y, z = co.T
nx, ny = normals[:, 0], normals[:, 1]
pu, pv = to_front(x, z)
Wd, Ht = info["front"]["size"]
uv["front"] = np.c_[pu / Wd, 1 - pv / Ht]
weight["front"] = np.maximum(0, -ny) ** 3 + 1e-4

bx, by, bw, bh = info["back"]["box"]; Wd, Ht = info["back"]["size"]
uv["back"] = np.c_[(bx + (xmax - x) / (xmax - xmin) * bw) / Wd, 1 - (by + (H - z) / H * bh) / Ht]
weight["back"] = np.maximum(0, ny) ** 3

sx, sy, sw, sh = info["side"]["box"]; Wd, Ht = info["side"]["size"]
# align height by height: mesh depth extent of each slice -> silhouette edges of that image row (profile faces image right = -Y)
n = 160
zi = np.clip((z / H * n).astype(int), 0, n - 1)
lo = np.array([y[zi == i].min() for i in range(n)]); hi = np.array([y[zi == i].max() for i in range(n)])
rows = info["side"]["rows"]
pick = lambda i: rows[int(np.clip(sy + (1 - (i + .5) / n) * sh, sy, sy + sh - 1))]
left = np.array([pick(i)[0] for i in range(n)], float); right = np.array([pick(i)[1] for i in range(n)], float)
k = np.ones(3) / 3
lo, hi, left, right = [np.convolve(np.pad(v, 1, mode="edge"), k, "valid") for v in (lo, hi, left, right)]
at = lambda v: np.interp(z, (np.arange(n) + .5) / n * H, v)
su = at(left) + (at(hi) - y) / np.maximum(at(hi) - at(lo), 1e-4) * (at(right) - at(left))
uv["side"] = np.c_[su / Wd, 1 - (sy + (H - z) / H * sh) / Ht]
weight["side"] = np.abs(nx) ** 3
# the arm hides the flank in the profile photo: everything behind it must not take arm pixels
groups = {g.index: g.name for g in o.vertex_groups}
is_arm = np.array([sum(g.weight for g in v.groups if groups[g.group].startswith(("forearm", "hand", "upperarm"))) > .5 for v in me.vertices])
cell = .012
occ = set()
for cy_, cz_ in zip((y[is_arm] / cell).astype(int), (z[is_arm] / cell).astype(int)):
    occ.update((cy_ + i, cz_ + j) for i in (-1, 0, 1) for j in (-1, 0, 1))
hidden = np.array([(int(a_ / cell), int(b_ / cell)) in occ for a_, b_ in zip(y, z)]) & ~is_arm & (z < 1.3)
weight["side"][hidden] = 0

M = np.array(info["face"]["from_front"]); Wd, Ht = info["face"]["size"]
q = np.c_[pu, pv] @ M[:, :2].T + M[:, 2]
uv["face"] = np.c_[q[:, 0] / Wd, 1 - q[:, 1] / Ht]
oval = np.array(info["face"]["oval_front"])
cx, cy = oval.mean(0); rx, ry = np.ptp(oval, 0) / 2
r = np.hypot((pu - cx) / (rx * 1.25), (pv - (cy - ry * .12)) / (ry * 1.35))
face_mask = (1 - smooth(.8, 1.05, r)) * smooth(.3, .75, -ny) * (y < 0)
weight["face"] = face_mask * 60

# side of the head: the front photo sees it edge-on (smears the ear), so the profile wins there
headside = smooth(1.44, 1.5, z) * smooth(.45, .75, np.abs(nx))
weight["side"] = weight["side"] * (1 + 40 * headside)
total = sum(weight.values())
loops = np.array([l.vertex_index for l in me.loops])
for name in uv:
    layer = me.uv_layers.new(name=name)
    layer.data.foreach_set("uv", uv[name][loops].astype(np.float32).ravel())
    attr = me.attributes.new("w_" + name, "FLOAT", "POINT")
    attr.data.foreach_set("value", (weight[name] / total).astype(np.float32))

mat = bpy.data.materials.new("canon"); nt = mat.node_tree
bsdf = nt.nodes["Principled BSDF"]; bsdf.inputs["Roughness"].default_value = .7
bsdf.inputs["Specular IOR Level"].default_value = .2
acc = None
for name in uv:
    t = nt.nodes.new("ShaderNodeTexImage"); t.extension = "EXTEND"
    t.image = bpy.data.images.load(os.path.join(os.path.abspath(W), name + ".png")); t.image.pack()
    m = nt.nodes.new("ShaderNodeUVMap"); m.uv_map = name
    nt.links.new(m.outputs["UV"], t.inputs["Vector"])
    a = nt.nodes.new("ShaderNodeAttribute"); a.attribute_name = "w_" + name
    mul = nt.nodes.new("ShaderNodeVectorMath"); mul.operation = "SCALE"
    nt.links.new(t.outputs["Color"], mul.inputs[0]); nt.links.new(a.outputs["Fac"], mul.inputs["Scale"])
    if acc is None:
        acc = mul.outputs[0]
    else:
        add = nt.nodes.new("ShaderNodeVectorMath")
        nt.links.new(acc, add.inputs[0]); nt.links.new(mul.outputs[0], add.inputs[1]); acc = add.outputs[0]
nt.links.new(acc, bsdf.inputs["Base Color"])
me.materials.clear(); me.materials.append(mat)

unweighted = sum(1 for v in me.vertices if not v.groups)
print("verts", len(me.vertices), "faces", len(me.polygons), "unweighted", unweighted)
bpy.ops.wm.save_as_mainfile(filepath=out)
