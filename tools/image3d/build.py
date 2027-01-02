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
L = np.array(info["landmarks_front"])
LW = np.array([from_front(px, py) for px, py in L])          # landmarks as world (x, z)
face_c = LW[[10, 152, 234, 454]].mean(0)
half_w, half_h = np.ptp(LW[:, 0]) / 2, np.ptp(LW[:, 1]) / 2
UPL = [78, 191, 80, 81, 82, 13, 312, 311, 310, 415, 308]
order = np.argsort(LW[UPL, 0]); lip_x, lip_z = LW[UPL, 0][order], LW[UPL, 1][order]
mouth_mid = np.array([(lip_x[0] + lip_x[-1]) / 2, np.interp((lip_x[0] + lip_x[-1]) / 2, lip_x, lip_z)])
bm = bmesh.new(); bm.from_mesh(me)
for _ in range(2):
    edges = [e for e in bm.edges if all(v.co.y < 0 and abs(v.co.x - face_c[0]) < half_w and abs(v.co.z - face_c[1]) < half_h for v in e.verts)]
    bmesh.ops.subdivide_edges(bm, edges=edges, cuts=1, use_grid_fill=True)
bmesh.ops.triangulate(bm, faces=bm.faces)
def in_mouth(p):
    return p.y < -.03 and lip_x[0] < p.x < lip_x[-1] and abs(p.z - mouth_mid[1]) < .02
geom = [f for f in bm.faces if in_mouth(f.calc_center_median())]
geom = list({g for f in geom for g in [f, *f.edges, *f.verts]})
# cut along the lip line, segment by segment, then separate the two lips
for i in range(len(lip_x) - 1):
    a_, b_ = Vector((lip_x[i], 0, lip_z[i])), Vector((lip_x[i + 1], 0, lip_z[i + 1]))
    nrm = Vector((-(b_.z - a_.z), 0, b_.x - a_.x)).normalized()
    fs = [f for f in bm.faces if f.calc_center_median().y < -.03 and a_.x - .001 <= f.calc_center_median().x <= b_.x + .001 and abs(f.calc_center_median().z - a_.z) < .025]
    g = list({g for f in fs for g in [f, *f.edges, *f.verts]})
    res = bmesh.ops.bisect_plane(bm, geom=g, plane_co=a_, plane_no=nrm, dist=1e-6)
seam = [e for e in bm.edges if all(v.co.y < -.03 and lip_x[0] - .001 <= v.co.x <= lip_x[-1] + .001 and abs(v.co.z - np.interp(v.co.x, lip_x, lip_z)) < 4e-4 for v in e.verts)]
bmesh.ops.split_edges(bm, edges=seam)
bm.to_mesh(me); bm.free(); me.update()
lower_tag = np.zeros(len(me.vertices), bool)                  # which side of the slit each vertex belongs to
for p in me.polygons:
    c = p.center
    if c.y < 0 and c.z < np.interp(c.x, lip_x, lip_z):
        lower_tag[list(p.vertices)] = True
for p in me.polygons:
    if p.center.z >= np.interp(p.center.x, lip_x, lip_z):
        for vi in p.vertices:
            if abs(me.vertices[vi].co.z - np.interp(me.vertices[vi].co.x, lip_x, lip_z)) > 4e-4:
                lower_tag[vi] = False
co = np.array([v.co for v in me.vertices])
for p in me.polygons:
    p.use_smooth = True
normals = np.array([v.normal for v in me.vertices])
x, y, z = co.T
print("lip seam edges", len(seam))
def surface_y(px, pz):
    near = y[(np.abs(x - px) < .006) & (np.abs(z - pz) < .006)]
    return float(near.min()) if len(near) else float(y[np.abs(z - pz) < .01].min())


mouth_mid_y = surface_y(*mouth_mid)
eye_y = surface_y(*LW[[33, 133]].mean(0))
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
if any(not v.groups for v in me.vertices):
    # bone-heat fails on this mesh: solve on a watertight voxel remesh, then copy the weights back
    proxy = o.copy(); proxy.data = o.data.copy(); bpy.context.scene.collection.objects.link(proxy)
    proxy.modifiers.clear(); proxy.parent = None; proxy.vertex_groups.clear()
    proxy.data.remesh_voxel_size = .012
    bpy.ops.object.select_all(action="DESELECT"); proxy.select_set(True); bpy.context.view_layer.objects.active = proxy
    bpy.ops.object.voxel_remesh()
    rig.select_set(True); bpy.context.view_layer.objects.active = rig
    bpy.ops.object.parent_set(type="ARMATURE_AUTO")
    assert all(v.groups for v in proxy.data.vertices), "bone heat failed on the proxy too"
    for g in proxy.vertex_groups:
        if g.name not in o.vertex_groups:
            o.vertex_groups.new(name=g.name)
    t = o.modifiers.new("w", "DATA_TRANSFER")
    t.object, t.use_vert_data, t.data_types_verts = proxy, True, {"VGROUP_WEIGHTS"}
    t.vert_mapping, t.layers_vgroup_select_src, t.layers_vgroup_select_dst = "POLYINTERP_NEAREST", "ALL", "NAME"
    bpy.ops.object.select_all(action="DESELECT"); o.select_set(True); bpy.context.view_layer.objects.active = o
    bpy.ops.object.modifier_move_to_index(modifier=t.name, index=0)
    bpy.ops.object.modifier_apply(modifier=t.name)
    bpy.data.objects.remove(proxy)
assert all(v.groups for v in me.vertices), "unweighted vertices left"
uv, weight = {}, {}
x, y, z = co.T
nx, ny = normals[:, 0], normals[:, 1]
pu, pv = to_front(x, z)
Wd, Ht = info["front"]["size"]
Wd_f, Ht_f = Wd, Ht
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
hidden = np.array([(int(a_ / cell), int(b_ / cell)) in occ for a_, b_ in zip(y, z)]) & ~is_arm & (z < H * .755)
weight["side"][hidden] = 0
weight["side"][is_arm & (z < H * .66)] = 0          # forearms and hands: the low-res profile is off by a few mm and streaks them

M = np.array(info["face"]["from_front"]); Wd, Ht = info["face"]["size"]
q = np.c_[pu, pv] @ M[:, :2].T + M[:, 2]
uv["face"] = np.c_[q[:, 0] / Wd, 1 - q[:, 1] / Ht]
oval = np.array(info["face"]["oval_front"])
# signed distance (front pixels, + inside) to the face contour: the close-up must not spill into hair, temples or collar
P_ = np.c_[pu, pv]; A_ = oval; B_ = np.roll(oval, -1, 0)
dist, inside = np.full(len(P_), np.inf), np.zeros(len(P_), bool)
for p0, p1 in zip(A_, B_):
    d_ = p1 - p0
    u = np.clip(((P_ - p0) @ d_) / max(d_ @ d_, 1e-9), 0, 1)
    dist = np.minimum(dist, np.linalg.norm(P_ - p0 - u[:, None] * d_, axis=1))
    if p0[1] != p1[1]:
        inside ^= ((p0[1] > P_[:, 1]) != (p1[1] > P_[:, 1])) & (P_[:, 0] < p0[0] + (P_[:, 1] - p0[1]) / (p1[1] - p0[1]) * d_[0])
sd = np.where(inside, dist, -dist)
fw_px = np.ptp(oval[:, 0])
cx = oval[:, 0].mean()
face_mask = smooth(-.02 * fw_px, .16 * fw_px, sd) * smooth(.25, .8, -ny) * (y < 0)
# above the brows the mesh corners are hair: keep forehead skin from the photos off them
browz = LW[[70, 300], 1].mean()
corner = smooth(browz, browz + .03, z) * smooth(.28 * fw_px, .42 * fw_px, np.abs(pu - cx)) * (y < 0)
face_mask *= 1 - corner
weight["front"] = weight["front"] * (1 - corner * .98)
# neck and collar seen from the front: the profile photo sits a few mm off there and ghosts
weight["side"] = weight["side"] * (1 - (1 - smooth(LW[152, 1] - .012, LW[152, 1], z)) * smooth(.2, .6, -ny) * (z > H * .72))
weight["face"] = face_mask * 60

# side of the head: the front photo sees it edge-on (smears the ear), so the profile wins there
headside = smooth(H * .835, H * .87, z) * smooth(.45, .75, np.abs(nx))
weight["side"] = weight["side"] * (1 + 40 * headside) + corner * .5
# blend weights relaxed over the surface so no seam between photos shows a hard or jagged edge
E = np.array([e.vertices[:] for e in me.edges])
deg = np.bincount(E.ravel(), minlength=len(co)).astype(float)
total = sum(weight.values())
for name in weight:
    w_ = weight[name] / total
    for _ in range(8):
        acc_ = np.bincount(E[:, 0], w_[E[:, 1]], len(co)) + np.bincount(E[:, 1], w_[E[:, 0]], len(co))
        w_ = .5 * w_ + .5 * acc_ / np.maximum(deg, 1)
    weight[name] = w_
total = sum(weight.values())
loops = np.array([l.vertex_index for l in me.loops])
for name in uv:
    layer = me.uv_layers.new(name=name)
    layer.data.foreach_set("uv", uv[name][loops].astype(np.float32).ravel())
    attr = me.attributes.new("w_" + name, "FLOAT", "POINT")
    attr.data.foreach_set("value", (weight[name] / total).astype(np.float32))

mat = bpy.data.materials.new("canon"); mat.use_nodes = True; nt = mat.node_tree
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
if "temple_hair" in spec:  # temples where the mesh hair is wider than in any photo: paint the canon hair colour
    paint = (smooth(browz + .006, browz + .022, z) * smooth(half_w * spec["temple_hair"], half_w * (spec["temple_hair"] + .22), np.abs(x - face_c[0]))
             * (y < mouth_mid_y + .075))
    img = bpy.data.images.load(os.path.join(os.path.abspath(W), "front.png"))
    px_ = np.array(img.pixels, np.float32).reshape(Ht_f, Wd_f, 4)[:, :, :3]
    fore = from_front(*L[10])
    top_px = to_front(fore[0], (fore[1] + H) / 2)             # middle of the hair above the forehead
    cu_, cv_ = int(top_px[0]), int(Ht_f - top_px[1])
    hair = np.median(px_[cv_ - 8:cv_ + 8, cu_ - 20:cu_ + 20].reshape(-1, 3), 0)
    hair = np.where(hair <= .04045, hair / 12.92, ((hair + .055) / 1.055) ** 2.4)    # stored sRGB -> linear
    attr = me.attributes.new("w_temple", "FLOAT", "POINT"); attr.data.foreach_set("value", paint.astype(np.float32))
    a = nt.nodes.new("ShaderNodeAttribute"); a.attribute_name = "w_temple"
    mix = nt.nodes.new("ShaderNodeMix"); mix.data_type = "RGBA"
    nt.links.new(a.outputs["Fac"], mix.inputs[0]); nt.links.new(acc, mix.inputs[6]); mix.inputs[7].default_value = (*hair, 1)
    acc = mix.outputs[2]
if "repaint" in spec:   # dark outfit + ponytail: paint over pixels another view or body part projected onto them
    r = spec["repaint"]

    def linear(c):
        return np.where(c <= .04045, c / 12.92, ((c + .055) / 1.055) ** 2.4)

    def pixels(name):
        im = bpy.data.images.load(os.path.join(os.path.abspath(W), name + ".png"))
        w_, h_ = im.size
        return np.array(im.pixels, np.float32).reshape(h_, w_, 4)[:, :, :3]      # row 0 = bottom

    face_px = pixels("face")
    h_, w_ = face_px.shape[:2]
    mid = face_px[h_ // 4: 3 * h_ // 4, w_ // 3: 2 * w_ // 3].reshape(-1, 3)
    skin_c = linear(np.median(mid[(mid[:, 0] > mid[:, 2] * 1.3) & (mid[:, 0] > .25)], 0) * .9)
    front_px = pixels("front")
    pu_, pv_ = to_front(x, z)                                     # this mesh has been re-split since the first projection
    crown = to_front(0, H * .975)
    cu_, cv_ = int(crown[0]), int(Ht_f - crown[1])
    hair_c = linear(np.median(front_px[cv_ - 8:cv_ + 8, cu_ - 20:cu_ + 20].reshape(-1, 3), 0))

    # a bare arm = arm-weighted AND skin in the front photo there (weights alone bleed onto the apron)
    fh_, fw_ = front_px.shape[:2]
    rgb = front_px[np.clip((fh_ - pv_).astype(int), 0, fh_ - 1), np.clip(pu_.astype(int), 0, fw_ - 1)]
    photo_skin = (rgb[:, 0] > .22) & (rgb[:, 0] > rgb[:, 1]) & (rgb[:, 0] > rgb[:, 2] * 1.25)
    arm_w = np.array([sum(g.weight for g in v.groups if groups[g.group].startswith(("forearm", "hand", "upperarm"))) for v in me.vertices])
    # per photo row, how far from the midline the arm's skin starts; everything further out (at arm depth) is arm
    sk_ = front_px[:, :, :]
    is_sk = (sk_[:, :, 0] > .22) & (sk_[:, :, 0] > sk_[:, :, 1]) & (sk_[:, :, 0] > sk_[:, :, 2] * 1.25)
    inner = np.full(fh_, np.inf)
    sil = info["front"]["rows"]
    for row in range(fh_):                                          # image rows, top first
        cols = np.flatnonzero(is_sk[fh_ - 1 - row])
        if len(cols) and sil[row]:
            cols = cols[(cols >= sil[row][0] - 2) & (cols <= sil[row][1] + 2)]
        if len(cols) > 6:
            inner[row] = np.percentile(np.abs(cols - midx), 3)
    rows_ = np.clip(pv_.astype(int), 0, fh_ - 1)
    seed = (arm_w > .3) & photo_skin & (z < r["sleeve"])
    zb = (z / .04).astype(int)
    depth = {b: np.median(y[seed & (zb == b)]) for b in np.unique(zb[seed])}
    yb = np.array([depth.get(b, np.nan) for b in zb])
    bare = (arm_w > .55) & (z < r["sleeve"]) & (np.abs(pu_ - midx) >= inner[rows_] - 5) & (np.abs(y - yb) < .085)
    head_y = J["head"].y
    tail = (y > head_y + r["tail_depth"]) & (z > J["chest"].z) & (z < J["head"].z + .06) & (np.abs(x) < .13)
    cloth = ~bare & ~tail & (z < r["collar"])

    def paint_where(mask, colour, channel, lo_, hi_, above):
        """Mix `colour` in on `mask`, where the HSV channel of the projected colour is above/below the ramp."""
        global acc
        key = f"rp{len(me.attributes)}"
        me.attributes.new(key, "FLOAT", "POINT").data.foreach_set("value", mask.astype(np.float32))
        at_ = nt.nodes.new("ShaderNodeAttribute"); at_.attribute_name = key
        fac = at_.outputs["Fac"]
        if channel is not None:
            hsv = nt.nodes.new("ShaderNodeSeparateColor"); hsv.mode = "HSV"; nt.links.new(acc, hsv.inputs[0])
            ramp = nt.nodes.new("ShaderNodeMapRange")
            ramp.inputs["From Min"].default_value, ramp.inputs["From Max"].default_value = lo_, hi_
            ramp.inputs["To Min"].default_value, ramp.inputs["To Max"].default_value = (0, 1) if above else (1, 0)
            nt.links.new(hsv.outputs[channel], ramp.inputs["Value"])
            mul_ = nt.nodes.new("ShaderNodeMath"); mul_.operation = "MULTIPLY"
            nt.links.new(fac, mul_.inputs[0]); nt.links.new(ramp.outputs["Result"], mul_.inputs[1]); fac = mul_.outputs[0]
        mix_ = nt.nodes.new("ShaderNodeMix"); mix_.data_type = "RGBA"
        nt.links.new(fac, mix_.inputs[0]); nt.links.new(acc, mix_.inputs[6]); mix_.inputs[7].default_value = (*colour, 1)
        acc = mix_.outputs[2]

    paint_where(cloth, linear(np.array(r["cloth"]) / 255), 2, .06, .11, True)     # bright on clothing -> cloth
    paint_where(cloth, linear(np.array(r["cloth"]) / 255), 1, .16, .3, True)      # brown/skin tones on clothing
    paint_where(bare, skin_c, 1, .4, .58, False)                                  # grey on a bare arm -> skin
    paint_where(tail, hair_c, 2, .03, .08, True)                                 # anything lighter than hair on the ponytail
nt.links.new(acc, bsdf.inputs["Base Color"])
# skin catches a soft sheen, cloth stays matte; folds in the photo cloth get a slight relief
is_hand = np.array([sum(g.weight for g in v.groups if groups[g.group].startswith("hand")) > .5 for v in me.vertices])
skin = np.clip(face_mask + is_hand, 0, 1)
attr = me.attributes.new("skin", "FLOAT", "POINT"); attr.data.foreach_set("value", skin.astype(np.float32))
sk = nt.nodes.new("ShaderNodeAttribute"); sk.attribute_name = "skin"
rough = nt.nodes.new("ShaderNodeMapRange"); rough.inputs["To Min"].default_value, rough.inputs["To Max"].default_value = .82, .52
nt.links.new(sk.outputs["Fac"], rough.inputs["Value"]); nt.links.new(rough.outputs["Result"], bsdf.inputs["Roughness"])
lum = nt.nodes.new("ShaderNodeRGBToBW"); nt.links.new(acc, lum.inputs["Color"])
amp = nt.nodes.new("ShaderNodeMapRange"); amp.inputs["To Min"].default_value, amp.inputs["To Max"].default_value = .35, .08
nt.links.new(sk.outputs["Fac"], amp.inputs["Value"])
bump = nt.nodes.new("ShaderNodeBump"); bump.inputs["Distance"].default_value = .004
nt.links.new(amp.outputs["Result"], bump.inputs["Strength"]); nt.links.new(lum.outputs["Val"], bump.inputs["Height"])
nt.links.new(bump.outputs["Normal"], bsdf.inputs["Normal"])
me.materials.clear(); me.materials.append(mat)

def smooth_np(a, b, v):
    return smooth(a, b, v)


o.shape_key_add(name="Basis")


def key(name, dz, dx=0):
    k = o.shape_key_add(name=name)
    p = co.copy(); p[:, 2] += dz; p[:, 0] += dx
    k.data.foreach_set("co", p.ravel().astype(np.float32))
    k.value = 0.0          # Blender 5 creates new keys at 1.0


front = (y < mouth_mid_y + .035)
half = (lip_x[-1] - lip_x[0]) / 2
across = np.clip(1 - ((x - mouth_mid[0]) / (half * 1.05)) ** 2, 0, 1) ** .6
line = np.interp(x, lip_x, lip_z)
chin_z = LW[152, 1]
below = lower_tag & front
# jaw: lower lip and chin drop together, fading out towards the cheeks and into the neck
jaw = np.clip(1 - (np.abs(x - mouth_mid[0]) / (half_w * .95)) ** 2, 0, 1)
t_ = smooth(line - .016, line - .004, z)                 # 1 right under the lip line, 0 on the chin
drop = below * (t_ * across + (1 - t_) * jaw * .8)
key("open", -.012 * drop * smooth(chin_z - .035, chin_z - .004, z))
# lip shapes for vowels: corners pulled out (i, e) or gathered in (o, u)
near_mouth = np.exp(-(((np.abs(x - mouth_mid[0]) - half) / .016) ** 2 + ((z - mouth_mid[1]) / .012) ** 2)) * front
side_ = np.sign(x - mouth_mid[0])
key("wide", .0012 * near_mouth, .0035 * near_mouth * side_)
key("round", 0, -.0042 * near_mouth * side_)
for side, ids in (("L", (362, 263, 386, 374, 385, 387)), ("R", (33, 133, 159, 145, 158, 160))):
    a_, b_, top, bot = ids[:4]
    ex = (LW[a_, 0] + LW[b_, 0]) / 2; ew = abs(LW[a_, 0] - LW[b_, 0]) / 2 * 1.15
    u = np.clip(1 - ((x - ex) / ew) ** 2, 0, 1)
    zu = LW[[a_, b_], 1].mean() + (LW[top, 1] - LW[[a_, b_], 1].mean()) * u
    zl = LW[[a_, b_], 1].mean() + (LW[bot, 1] - LW[[a_, b_], 1].mean()) * u - .0006
    zt = zu + .011
    newz = z.copy()
    eye = (z >= zl) & (z <= zu); lid = (z > zu) & (z < zt)
    newz[eye] = zl[eye] + (z[eye] - zl[eye]) * .06
    at_zu = zl + (zu - zl) * .06
    newz[lid] = at_zu[lid] + (z[lid] - zu[lid]) / (zt[lid] - zu[lid]) * (zt[lid] - at_zu[lid])
    key("blink." + side, (newz - z) * (u > 0) * (y < eye_y + .02))
brow = np.zeros(len(z))
for ids in ([70, 63, 105, 66, 107], [336, 296, 334, 293, 300]):
    bx_, bz_ = LW[ids].mean(0)
    brow += np.exp(-(((x - bx_) / .022) ** 2 + ((z - bz_) / .010) ** 2))
key("brow_up", .005 * brow * (y < eye_y + .02))
inner = np.zeros(len(z)); toward = np.zeros(len(z))
for ids in ([55, 65, 107], [285, 295, 336]):          # inner brow ends pull down and together
    bx_, bz_ = LW[ids].mean(0)
    g_ = np.exp(-(((x - bx_) / .014) ** 2 + ((z - bz_) / .009) ** 2)) * (y < eye_y + .02)
    inner += g_; toward += g_ * np.sign(face_c[0] - bx_)
key("frown", -.0038 * inner, .0022 * toward)
# dark mouth interior just behind the slit, carried by the head bone
pts = []
for xx_ in np.linspace(lip_x[0] + .003, lip_x[-1] - .003, 9):
    zz = float(np.interp(xx_, lip_x, lip_z))
    deep = max(surface_y(xx_, zz), surface_y(xx_, zz - .012), mouth_mid_y) + .012      # follow the face's curve
    taper = max(0.0, 1 - ((xx_ - mouth_mid[0]) / (half * 1.05)) ** 2) ** .5
    pts += [(xx_, deep, zz + .003 * taper), (xx_, deep, zz - .017 * taper)]
mm = bpy.data.meshes.new("mouth"); mm.from_pydata(pts, [], [(i, i + 1, i + 3, i + 2) for i in range(0, 16, 2)])
dark = bpy.data.materials.new("mouth"); dark.use_nodes = True; b = dark.node_tree.nodes["Principled BSDF"]
b.inputs["Base Color"].default_value = (.035, .008, .008, 1); b.inputs["Roughness"].default_value = .8
mm.materials.append(dark)
mo = bpy.data.objects.new("mouth", mm); bpy.context.scene.collection.objects.link(mo)
mo.parent = rig; mo.parent_type = "BONE"; mo.parent_bone = "head"
bpy.context.view_layer.update()
mo.matrix_world.identity()
unweighted = sum(1 for v in me.vertices if not v.groups)
print("verts", len(me.vertices), "faces", len(me.polygons), "unweighted", unweighted)
if "glasses" in spec:  # real frames traced on the front photo, rigid on the head
    g = spec["glasses"]["front.jpg"]
    front_y = surface_y(*LW[[6, 197]].mean(0)) - .008
    frame = bpy.data.materials.new("frame"); frame.use_nodes = True; b = frame.node_tree.nodes["Principled BSDF"]
    b.inputs["Base Color"].default_value = (.018, .018, .02, 1); b.inputs["Roughness"].default_value = .35
    cu = bpy.data.curves.new("glasses", "CURVE"); cu.dimensions = "3D"; cu.bevel_depth, cu.bevel_resolution = .0017, 2
    cu.use_fill_caps = True

    def rounded(pts, k=5):  # closed Catmull-Rom through the traced corners
        out_ = []
        n = len(pts)
        for i in range(n):
            p0, p1, p2, p3 = [np.array(pts[(i + j - 1) % n], float) for j in range(4)]
            for u in np.linspace(0, 1, k, endpoint=False):
                out_.append(tuple(.5 * (2 * p1 + (p2 - p0) * u + (2 * p0 - 5 * p1 + 4 * p2 - p3) * u * u + (3 * p1 - p0 - 3 * p2 + p3) * u ** 3)))
        return out_

    def stroke(points, closed=False):
        sp = cu.splines.new("POLY"); sp.points.add(len(points) - 1)
        for i, p in enumerate(points):
            sp.points[i].co = (*p, 1)
        sp.use_cyclic_u = closed

    def at(px, py, depth=0.0):
        wx, wz = from_front(px, py)
        return (wx, front_y + depth, wz + .006)

    for poly in g["lenses"]:
        xs = [p[0] for p in poly]; mid = (min(xs) + max(xs)) / 2; wrap = (max(xs) - min(xs)) / 2
        stroke([at(px, py, .006 * ((px - mid) / wrap) ** 2) for px, py in rounded(poly)], True)
    stroke([at(*p) for p in g["lines"][0]])
    for line, ids in ((g["lines"][1], (234, 127)), (g["lines"][2], (454, 356))):  # temples run back to the ears
        hinge = at(*(line[0] if line is g["lines"][2] else line[-1]), .006)
        side = -1 if hinge[0] < face_c[0] else 1
        ear_x = hinge[0] + side * .012
        stroke([hinge, (ear_x, hinge[1] + .045, hinge[2] + .001), (ear_x, hinge[1] + .1, hinge[2] - .004), (ear_x - side * .004, hinge[1] + .118, hinge[2] - .022)])
    go = bpy.data.objects.new("glasses", cu); bpy.context.scene.collection.objects.link(go)
    cu.materials.append(frame)
    go.parent = rig; go.parent_type = "BONE"; go.parent_bone = "head"
    bpy.context.view_layer.update()
    go.matrix_world.identity()
bpy.ops.wm.save_as_mainfile(filepath=out)
