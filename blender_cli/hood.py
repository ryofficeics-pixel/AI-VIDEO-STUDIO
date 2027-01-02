"""Nadya's raised raincoat hood: built in Blender around whatever head the model has; hidden until --silhouette."""
import math
import bmesh, bpy
import numpy as np
import rig_and_face as R

HEAD = "DEF-spine.006"


def add(cid, meshes, rig, color_hex):
    z0 = rig.data.bones[HEAD].head_local.z
    co = np.concatenate([R.mesh_co(o.data) for o in meshes])
    head = co[(co[:, 2] > z0 + .03) & (np.abs(co[:, 0]) < .2)]
    lo, hi = np.percentile(head, .5, axis=0), np.percentile(head, 99.5, axis=0)
    cx, cy = (lo[0] + hi[0]) / 2, (lo[1] + hi[1]) / 2
    face, back, top, bottom = lo[1], hi[1], hi[2] + .012, z0 - .085
    hw = (hi[0] - lo[0]) / 2                                        # the hood hugs the measured head
    # profile from crown (t=0) to collar: half width, front y, back y, half opening angle (deg)
    T = (0, .08, .20, .40, .64, .82, 1)
    WIDTH = (.012, hw * .62, hw * .96, hw + .012, hw + .008, hw * .94, hw + .028)
    FRONT = (cy - .02, cy - .065, face - .014, face - .034, face - .012, face + .026, cy - .055)
    BACK = (cy + .02, back - .020, back + .004, back + .014, back + .008, back + .006, back + .030)
    OPEN = (6, 30, 46, 52, 48, 36, 16)
    rows, cols = 36, 64
    bm = bmesh.new()
    uv = bm.loops.layers.uv.new("UVMap")
    grid = []
    ts = np.linspace(0, 1, rows + 1)
    curves = []
    for v in (WIDTH, FRONT, BACK, OPEN):
        c = np.interp(ts, T, v)
        for _ in range(5):                                          # round the profile, ends fixed
            c[1:-1] = (c[:-2] + 2 * c[1:-1] + c[2:]) / 4
        curves.append(c)
    for i in range(rows + 1):
        t = i / rows
        w, f, k, o = (float(c[i]) for c in curves)
        mid, deep = (f + k) / 2, (k - f) / 2
        ring = []
        for j in range(cols + 1):
            a = math.radians(o + (360 - 2 * o) * j / cols)          # 0 = straight ahead (-y)
            ca = math.cos(a)
            fold = 1 + .018 * math.sin(a * 9) * math.sin(t * math.pi) # soft fabric folds
            ring.append(bm.verts.new((cx + w * math.sin(a) * fold,
                                      mid - math.copysign(abs(ca) ** .45, ca) * deep * fold,
                                      top - (top - bottom) * t)))
        grid.append(ring)
    for i in range(rows):
        for j in range(cols):
            face_ = bm.faces.new((grid[i][j], grid[i + 1][j], grid[i + 1][j + 1], grid[i][j + 1]))
            for loop, (u, v) in zip(face_.loops, ((j, i), (j, i + 1), (j + 1, i + 1), (j + 1, i))):
                loop[uv].uv = (u / cols, 1 - v / rows)
    bm.normal_update()
    me = bpy.data.meshes.new(f"{cid}_hood_up"); bm.to_mesh(me); bm.free()
    for p in me.polygons:
        p.use_smooth = True
    o = bpy.data.objects.new(f"{cid}_hood_up", me); bpy.context.scene.collection.objects.link(o)
    mat = bpy.data.materials.new(f"{cid}__hood"); mat.use_nodes = True
    b = mat.node_tree.nodes["Principled BSDF"]
    rgb = [int(color_hex[i:i + 2], 16) / 255 for i in (1, 3, 5)]
    b.inputs["Base Color"].default_value = (*[v / 12.92 if v <= .04045 else ((v + .055) / 1.055) ** 2.4 for v in rgb], 1)
    b.inputs["Roughness"].default_value = .38                   # wet raincoat
    me.materials.append(mat)
    mod = o.modifiers.new("thick", "SOLIDIFY"); mod.thickness = .006
    bpy.context.view_layer.objects.active = o
    bpy.ops.object.modifier_apply(modifier=mod.name)
    R.attach(o, rig, HEAD)
    o["kb_hood"] = True
    o.hide_render = True
    return o
