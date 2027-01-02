#!/usr/bin/env python3
"""Developer tool: dump an approved .blend (written by Blender 5.x) into a version-neutral .npz for 4.2.
Usage (with bpy/Blender 5.x): python export_canon.py <approved.blend> <out.npz>"""
import json, sys
import bpy
import numpy as np

blend, out = sys.argv[-2], sys.argv[-1]
bpy.ops.wm.open_mainfile(filepath=blend)
body, mouth, rig = (bpy.data.objects[n] for n in ("body", "mouth", "rig"))
me = body.data
data = {}


def arr(coll, attr, n, dtype=np.float32):
    a = np.empty(len(coll) * n, dtype); coll.foreach_get(attr, a); return a.reshape(len(coll), n) if n > 1 else a


data["co"] = arr(me.vertices, "co", 3)
data["loop_vert"] = arr(me.loops, "vertex_index", 1, np.int32)
data["poly_start"] = arr(me.polygons, "loop_start", 1, np.int32)
data["poly_total"] = arr(me.polygons, "loop_total", 1, np.int32)
for uv in me.uv_layers:
    data[f"uv_{uv.name}"] = arr(uv.data, "uv", 2)
for a in me.attributes:
    if a.domain == "POINT" and a.data_type == "FLOAT":
        data[f"attr_{a.name}"] = arr(a.data, "value", 1)
for k in me.shape_keys.key_blocks:
    data[f"key_{k.name}"] = arr(k.data, "co", 3)
for g in body.vertex_groups:
    w = np.zeros(len(me.vertices), np.float32)
    for v in me.vertices:
        for x in v.groups:
            if x.group == g.index:
                w[v.index] = x.weight
    data[f"weight_{g.name}"] = w
world = np.array(mouth.matrix_world)
data["mouth_co"] = (arr(mouth.data.vertices, "co", 3) @ world[:3, :3].T + world[:3, 3]).astype(np.float32)
data["mouth_faces"] = np.array([list(p.vertices) for p in mouth.data.polygons], np.int32)

go = bpy.data.objects.get("glasses")
if go:                                                           # a bevelled curve: store it as a mesh
    gm = bpy.data.meshes.new_from_object(go.evaluated_get(bpy.context.evaluated_depsgraph_get()))
    w = np.array(go.matrix_world)
    data["glasses_co"] = (arr(gm.vertices, "co", 3) @ w[:3, :3].T + w[:3, 3]).astype(np.float32)
    data["glasses_loop_vert"] = arr(gm.loops, "vertex_index", 1, np.int32)
    data["glasses_poly_total"] = arr(gm.polygons, "loop_total", 1, np.int32)

PROPS = ("operation", "data_type", "blend_type", "mode", "uv_map", "attribute_name", "extension", "clamp", "use_clamp")
mat = me.materials[0]
nodes, links = [], []
for n in mat.node_tree.nodes:
    d = {"name": n.name, "type": n.bl_idname, "props": {p: getattr(n, p) for p in PROPS if hasattr(n, p)}, "inputs": {}}
    if n.bl_idname == "ShaderNodeTexImage":
        d["image"] = n.image.name
        data[f"image_{n.image.name}"] = np.frombuffer(n.image.packed_file.data, np.uint8)
    for s in n.inputs:
        if not s.is_linked and hasattr(s, "default_value") and s.type in ("VALUE", "INT", "BOOLEAN", "VECTOR", "RGBA"):
            v = s.default_value
            d["inputs"][s.identifier] = v if isinstance(v, (int, float, bool)) else list(v)
    nodes.append(d)
for l in mat.node_tree.links:
    links.append([l.from_node.name, l.from_socket.identifier, l.to_node.name, l.to_socket.identifier])
m = mouth.data.materials[0].node_tree.nodes["Principled BSDF"]
meta = {"source": blend.replace("\\", "/").split("series/")[-1], "nodes": nodes, "links": links,
        "mouth_color": list(m.inputs["Base Color"].default_value),
        "bones": {b.name: [list(b.head_local), list(b.tail_local)] for b in rig.data.bones}}
data["meta"] = np.frombuffer(json.dumps(meta).encode(), np.uint8)
np.savez_compressed(out, **data)
print("wrote", out, len(me.vertices), "verts")
