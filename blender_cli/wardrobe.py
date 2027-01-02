"""Clothes are shells of the body mesh (same UVs and weights, so they follow the rig); props are small primitives."""
import math
import bpy, bmesh
import numpy as np
from mathutils import Vector, Matrix, geometry, kdtree
import materials_pbr as M
import rig_and_face as R
from common import lin

# name: (offset m, smoothing passes, colour key in data/look, material)
GARMENTS = {
    "tshirt": (.005, 2, "tshirt", "fabric"), "shirt": (.005, 2, "shirt", "fabric"), "shirt_rolled": (.005, 2, "shirt_rolled", "fabric"),
    "trousers": (.007, 3, "trousers", "fabric"), "leather_shoes": (.006, 14, "leather_shoes", "leather"),
    "forensic_vest": (.013, 5, "forensic_vest", "fabric"), "apron": (.016, 6, "apron", "fabric"),
    "suit": (.013, 4, "suit", "fabric"), "leather_jacket": (.015, 4, "leather_jacket", "leather"),
    "lab_coat": (.018, 6, "lab_coat", "fabric"), "raincoat_hooded": (.018, 6, "raincoat_hooded", "fabric"),
    "nitrile_gloves": (.0012, 0, "nitrile_gloves", "rubber"),
}
LAYER = ["tshirt", "shirt", "shirt_rolled", "trousers", "leather_shoes", "forensic_vest", "apron", "suit", "leather_jacket",
         "lab_coat", "raincoat_hooded", "nitrile_gloves"]                     # inner to outer


def regions(body, joints):
    names = {g.index: g.name for g in body.vertex_groups}
    out = []
    for v in body.data.vertices:
        g = max((g for g in v.groups if names[g.group].startswith("DEF-")), key=lambda g: g.weight, default=None)
        n = names[g.group][4:] if g else ""
        if n in ("spine.004", "spine.005"):                      # spine.004 starts on the upper chest
            r = "torso" if v.co.z < np.array(joints["spine.005"][0])[2] - .012 else "neck"
        elif n == "spine.006":
            r = "head"
        elif n.startswith(("spine", "pelvis", "breast", "shoulder")):
            r = "torso"
        elif n.startswith("upper_arm") or n.startswith("elbow"):
            r = "uarm"
        elif n.startswith("forearm"):
            r = "farm"
        elif n.startswith(("hand", "palm", "f_", "thumb")):
            r = "hand"
        elif n.startswith("thigh"):
            r = "thigh"
        elif n.startswith(("shin", "knee")):
            r = "shin"
        elif n.startswith(("foot", "toe")):
            r = "foot"
        else:
            r = "head"
        out.append(r)
    return np.array(out)


def selection(name, co, reg, J):
    x, y, z = co.T
    is_ = lambda *r: np.isin(reg, r)
    head = lambda b: np.array(J[b][0])
    hips, waist, chest = head("spine")[2], head("spine.001")[2], head("spine.003")[2]
    neck = head("spine.005")[2]
    knee, ankle = head("shin.L")[2], head("foot.L")[2]
    along = np.zeros(len(co))                                    # 0 at the elbow, 1 at the wrist
    for side, sx in (("L", x > 0), ("R", x <= 0)):
        a, b = head(f"forearm.{side}"), head(f"hand.{side}")
        along[sx] = (co[sx] - a) @ (b - a) / ((b - a) @ (b - a))
    front = y < head("spine.003")[1]
    sleeve = lambda t: is_("uarm") | (is_("farm") & (along < t))
    torso_up = is_("torso", "thigh") & (z > waist - .11) & (z < neck + .01)
    upper = is_("torso", "thigh") & (z > hips - .04) & (z < neck + .01)
    gap = lambda w, top: front & (np.abs(x) < w + np.clip((z - chest) / max(neck - chest, .01), 0, 1) * top)
    if name == "tshirt":
        return torso_up | (is_("uarm") & (np.abs(x) < abs(head("forearm.L")[0]) * .92))
    if name == "shirt":
        return torso_up | sleeve(.93)
    if name == "shirt_rolled":
        return torso_up | sleeve(.38)
    if name == "trousers":
        return (is_("torso") & (z <= waist + .02)) | is_("thigh") | (is_("shin", "foot") & (z > ankle - .015))
    if name == "leather_shoes":
        return is_("foot") | (is_("shin") & (z <= ankle + .05))
    if name == "leather_jacket":
        return (torso_up & (z > waist - .05) & ~gap(.035, .03)) | sleeve(.45)
    if name == "suit":
        return (upper & ~gap(.012, .06)) | sleeve(.92)
    if name == "forensic_vest":
        return torso_up & ~gap(.012, .04) & ~(np.abs(x) > abs(head("upper_arm.L")[0]) * .92)
    if name == "lab_coat":
        return (upper & ~gap(.03, .045)) | sleeve(.93)
    if name == "raincoat_hooded":
        return (upper & ~(gap(0, .05) & (z > chest + .08))) | sleeve(.94)
    if name == "apron":                                          # fully draped, see TAILS
        return np.zeros(len(co), bool)
    if name == "nitrile_gloves":
        return is_("hand") | (is_("farm") & (along > .9))
    raise KeyError(name)


def _neighbours(me):
    nb = [[] for _ in me.vertices]
    for e in me.edges:
        a, b = e.vertices
        nb[a].append(b); nb[b].append(a)
    return nb


def shell(body, sel, offset, passes, name, mat):
    o = body.copy(); o.data = body.data.copy(); o.name = name; o.data.name = name
    bpy.context.scene.collection.objects.link(o)
    o.shape_key_clear()
    normals = np.array([v.normal for v in body.data.vertices])
    bm = bmesh.new(); bm.from_mesh(o.data)
    idx = bm.verts.layers.int.new("src")
    for i, v in enumerate(bm.verts):
        v[idx] = i
    bmesh.ops.delete(bm, geom=[f for f in bm.faces if not all(sel[v[idx]] for v in f.verts)], context="FACES")
    bmesh.ops.delete(bm, geom=[v for v in bm.verts if not v.link_faces], context="VERTS")
    inner = [v for v in bm.verts if not v.is_boundary]
    for _ in range(passes):                                      # hide anatomy under the cloth
        bmesh.ops.smooth_vert(bm, verts=inner, factor=.6, use_axis_x=True, use_axis_y=True, use_axis_z=True)
    for v in bm.verts:
        v.co += Vector(normals[v[idx]].tolist()) * offset
    bm.verts.layers.int.remove(idx)
    relax_edges(bm)
    hem(bm, offset * .8)
    bm.to_mesh(o.data); bm.free()
    o.data.materials.clear(); o.data.materials.append(mat)
    for p in o.data.polygons:
        p.material_index, p.use_smooth = 0, True
    return o


def copy_weights(o, body, co, idx):
    """Give each vertex of `o` the deform weights of the nearest of the body vertices `idx`."""
    tree = kdtree.KDTree(len(idx))
    for i in idx:
        tree.insert(co[i], int(i))
    tree.balance()
    groups = {}
    for v in o.data.vertices:
        for g in body.data.vertices[tree.find(v.co)[1]].groups:
            n = body.vertex_groups[g.group].name
            if n.startswith("DEF-"):
                groups.setdefault(n, []).append((v.index, g.weight))
    for n, vw in groups.items():
        vg = o.vertex_groups.new(name=n)
        for i, weight in vw:
            vg.add([i], weight, "REPLACE")


def drape(body, co, legs, name, mat, z_top, z_bottom, pad, sector, levels=16, around=64):
    """Cloth that hangs (coat tails, apron): loops around the outline of hips and legs that never tighten going down.
    `sector(x, angle, z)` says which part of the loop exists; angle 0 = front."""
    idx = np.flatnonzero(legs)
    pts = co[idx]
    cy = float(pts[np.abs(pts[:, 2] - z_top) < .03, 1].mean())
    angles = np.linspace(-math.pi, math.pi, around, endpoint=False)
    dirs = np.stack([np.sin(angles), -np.cos(angles)], 1)
    radius, rows = np.zeros(around), []
    for z in np.linspace(z_top, z_bottom, levels):
        band = pts[np.abs(pts[:, 2] - z) < .035][:, :2] - (0, cy)
        hull = [Vector(band[i]) for i in geometry.convex_hull_2d([Vector(p) for p in band])]
        here = np.zeros(around)
        for k, d in enumerate(dirs):
            for i, a in enumerate(hull):
                b = hull[(i + 1) % len(hull)]
                e, den = b - a, d[0] * (b - a).y - d[1] * (b - a).x
                if abs(den) < 1e-9:
                    continue
                t, u = (a.x * e.y - a.y * e.x) / den, (a.x * d[1] - a.y * d[0]) / den
                if t > 0 and -1e-6 <= u <= 1 + 1e-6:
                    here[k] = max(here[k], t)
        radius = np.maximum(radius, (np.roll(here, 1) + here * 2 + np.roll(here, -1)) / 4 if len(rows) else here)
        grow = pad * (.35 + 1.15 * (z_top - z) / max(z_top - z_bottom, 1e-6))          # slight A-line
        rows.append([(float(dirs[k, 0] * (radius[k] + grow)), float(cy + dirs[k, 1] * (radius[k] + grow)), float(z)) for k in range(around)])
    bm = bmesh.new(); uv = bm.loops.layers.uv.new("UVMap")
    verts = [[bm.verts.new(p) for p in row] for row in rows]
    for i in range(levels - 1):
        for k in range(around):
            j = (k + 1) % around
            low = rows[i + 1][k][2]
            if not (sector(rows[i][k][0], angles[k], low) and sector(rows[i][j][0], angles[j], low)):
                continue
            f = bm.faces.new((verts[i][k], verts[i + 1][k], verts[i + 1][j], verts[i][j]))
            f.smooth = True
            for lp, (s, t) in zip(f.loops, ((k, i), (k, i + 1), (k + 1, i + 1), (k + 1, i))):
                lp[uv].uv = (s / around, 1 - t / (levels - 1))
    bmesh.ops.delete(bm, geom=[v for v in bm.verts if not v.link_faces], context="VERTS")
    o = _obj(name, bm, mat)
    copy_weights(o, body, co, idx)
    return o


def shoe(body, co, sel, name, mat):
    """Convex hull of one foot: a closed shoe with no toes. Weights come from the nearest foot vertex."""
    idx = np.flatnonzero(sel)
    pts = co[idx]
    centre = pts.mean(0)
    bm = bmesh.new()
    for p in pts:
        d = p - centre
        q = p + d / max(np.linalg.norm(d), 1e-6) * .007
        bm.verts.new((q[0], q[1], max(q[2], 0.0)))
    hull = bmesh.ops.convex_hull(bm, input=bm.verts[:])
    bmesh.ops.delete(bm, geom=[v for v in set(hull["geom_interior"]) | set(hull["geom_unused"]) if isinstance(v, bmesh.types.BMVert) and v.is_valid],
                     context="VERTS")
    bmesh.ops.triangulate(bm, faces=bm.faces[:])
    bmesh.ops.subdivide_edges(bm, edges=bm.edges[:], cuts=2, use_grid_fill=True)
    for _ in range(4):                                           # round the hull into a shoe
        bmesh.ops.smooth_vert(bm, verts=[v for v in bm.verts if v.co.z > .004], factor=.6, use_axis_x=True, use_axis_y=True, use_axis_z=True)
    bm.loops.layers.uv.new("UVMap")
    bm.normal_update()
    for f in bm.faces:
        f.smooth = True
    o = _obj(name, bm, mat)
    bpy.ops.object.select_all(action="DESELECT"); o.select_set(True); bpy.context.view_layer.objects.active = o
    bpy.ops.object.mode_set(mode="EDIT"); bpy.ops.mesh.select_all(action="SELECT")
    bpy.ops.uv.smart_project(island_margin=.02); bpy.ops.object.mode_set(mode="OBJECT")
    copy_weights(o, body, co, idx)
    return o


def relax_edges(bm, passes=12):
    """The selection follows the body's faces, so cut lines come out saw-toothed: straighten each open edge."""
    rim = {v: [e.other_vert(v) for e in v.link_edges if e.is_boundary] for v in bm.verts if v.is_boundary}
    for _ in range(passes):
        new = {v: v.co * .4 + (n[0].co + n[1].co) * .3 for v, n in rim.items() if len(n) == 2}
        for v, co in new.items():
            v.co = co


def hem(bm, depth):
    """Fold every open edge toward the body so the cloth has a visible thickness and no gap shows underneath."""
    bm.normal_update()
    normal = {v: v.normal.copy() for v in bm.verts if v.is_boundary}
    edges = [e for e in bm.edges if e.is_boundary]
    if not edges:
        return
    out = bmesh.ops.extrude_edge_only(bm, edges=edges)["geom"]
    for v in (g for g in out if isinstance(g, bmesh.types.BMVert)):
        source = next(e.other_vert(v) for e in v.link_edges if e.other_vert(v) in normal)
        v.co -= normal[source] * depth


def tails(name, body, co, reg, skin, J, cid, mat):
    head = lambda b: np.array(J[b][0])
    hips, waist, chest, knee = head("spine")[2], head("spine.001")[2], head("spine.003")[2], head("shin.L")[2]
    legs = skin & np.isin(reg, ("torso", "thigh", "shin"))
    d = lambda suffix, top, low, pad, sector: drape(body, co, legs, f"{cid}_{name}_{suffix}", mat, float(top), float(low), pad, sector)
    if name == "suit":
        return [d("tail", hips + .03, hips - .13, .015, lambda x, a, z: abs(a) > .09)]
    if name in ("lab_coat", "raincoat_hooded"):
        front = .34 if name == "lab_coat" else .05
        return [d("tail", hips + .03, knee - .03, .018, lambda x, a, z: abs(a) > front)]
    if name == "apron":
        return [d("front", chest + .07, knee + .06, .018, lambda x, a, z: abs(a) < 1.3 and (z < waist + .03 or abs(x) < .12))]
    return []


def dress(cid, ch, body, rig, J):
    """Make the garments, then remove every face that an outer layer hides (no poke-through, fewer triangles)."""
    data, look = ch["data"], ch["look"]
    colors = {**data.get("wardrobe", {}), **look.get("colors", {})}
    colors.setdefault("suit", data.get("wardrobe", {}).get("suit"))
    me = body.data
    co, reg = R.mesh_co(me), regions(body, J)
    skin = R.group_mask(body, "body")
    faces = [list(p.vertices) for p in me.polygons]
    nb = _neighbours(me)
    order = sorted(look["garments"], key=LAYER.index)
    sels = {n: selection(n, co, reg, J) & skin for n in order}

    def covered(sel):                                            # two rings inside a garment's edge
        inner = sel.copy()
        for _ in range(2):
            inner = np.array([inner[i] and all(inner[j] for j in nb[i]) for i in range(len(inner))])
        return inner
    cov = {n: covered(sels[n]) for n in order}
    objs = []
    for k, name in enumerate(order):
        offset, passes, key, kind = GARMENTS[name]
        outer = [cov[n] for n in order[k + 1:]]
        sel = sels[name] & ~np.logical_or.reduce(outer) if outer else sels[name]
        if name == "leather_shoes":
            mat = M.leather(cid, name, colors[key])
            for side in ("L", "R"):
                o = shoe(body, co, skin & ((reg == "foot") | ((reg == "shin") & (co[:, 2] < np.array(J["foot.L"][0])[2] + .012))) & ((co[:, 0] > 0) == (side == "L")), f"{cid}_shoe_{side}", mat)
                R.attach(o, rig)
                objs.append(o)
            continue
        if kind == "rubber":
            mat = M.solid(cid, name, colors[key], rough=.35, coat=.2)
        else:
            mat = (M.leather if kind == "leather" else M.fabric)(cid, name, colors[key])
        for o in tails(name, body, co, reg, skin, J, cid, mat):
            R.attach(o, rig)
            objs.append(o)
        if name == "apron":
            continue
        o = shell(body, sel, offset, passes, f"{cid}_{name}", mat)
        R.attach(o, rig)
        objs.append(o)
        if name == "raincoat_hooded":                            # hood worn down: a loose fold behind the neck
            s3 = np.array(J["spine.003"][0])
            hood = (reg == "torso") & (co[:, 2] > s3[2]) & (co[:, 1] > s3[1]) & skin
            h = shell(body, hood, .045, 10, f"{cid}_hood", mat); R.attach(h, rig); objs.append(h)
    return objs, np.logical_or.reduce([cov[n] for n in order]) | ~skin


def strip_body(body, drop):
    bm = bmesh.new(); bm.from_mesh(body.data); bm.verts.ensure_lookup_table()
    bmesh.ops.delete(bm, geom=[bm.verts[i] for i in np.flatnonzero(drop)], context="VERTS")
    bm.to_mesh(body.data); bm.free()
    for m in list(body.modifiers):
        if m.type == "MASK":
            body.modifiers.remove(m)
    for p in body.data.polygons:
        p.use_smooth = True


# ---------------------------------------------------------------- painted skin and hair textures
def paint_skin(cid, ch, body, J):
    """Moustache, stubble and eye bags painted into a packed copy of the CC0 skin texture (survives GLB export)."""
    look = ch["look"]
    me = body.data
    co = R.mesh_co(me)
    head = lambda b: np.array(J[b][0])
    lip = head("lip.T.L"); corner = np.array(J["lip.T.L.001"][1])
    half, chin = abs(corner[0]), np.array(J["chin"][0])[2]
    x, y, z = co.T
    front = y < lip[1] + .03
    soft = lambda v: np.clip(v, 0, 1)
    upper = lip[2] + .004
    mous = front * soft(1 - np.abs(z - (upper + .004)) / .006) * soft((half * 1.15 - np.abs(x)) / .008)
    stub = front * soft((upper + .012 - z) / .008) * soft((z - chin + .02) / .015) * soft((.055 - np.abs(x)) / .015)
    bags = np.zeros(len(co))
    for s in "LR":
        eye = head(f"eye.{s}")
        d = ((x - eye[0]) / .019) ** 2 + ((z - (eye[2] - .016)) / .007) ** 2
        bags = np.maximum(bags, soft(1.4 - d) * (y < eye[1] + .02))
    layers = [(mous, (.09, .075, .065), look.get("moustache", 0)), (stub, (.2, .16, .14), look.get("stubble", 0) * .6),
              (bags, (.33, .19, .17), look.get("eyebags", 0) * .55)]
    path = R.asset("skins", look["skin"], "png")
    img = M.pixels(path)
    h, w = img.shape[:2]
    uv = me.uv_layers.active.data
    me.calc_loop_triangles()
    for amount, colour, strength in layers:
        if not strength:
            continue
        a = amount * strength
        for t in me.loop_triangles:
            vals = a[list(t.vertices)]
            if vals.max() <= 0:
                continue
            p = np.array([uv[i].uv for i in t.loops]) * (w, h)
            lo, hi = np.floor(p.min(0)).astype(int), np.ceil(p.max(0)).astype(int) + 1
            gx, gy = np.meshgrid(np.arange(max(lo[0], 0), min(hi[0], w)), np.arange(max(lo[1], 0), min(hi[1], h)))
            d = (p[1] - p[0])[0] * (p[2] - p[0])[1] - (p[2] - p[0])[0] * (p[1] - p[0])[1]
            if abs(d) < 1e-9 or not gx.size:
                continue
            dx, dy = gx + .5 - p[0][0], gy + .5 - p[0][1]
            b1 = (dx * (p[2] - p[0])[1] - dy * (p[2] - p[0])[0]) / d
            b2 = (dy * (p[1] - p[0])[0] - dx * (p[1] - p[0])[1]) / d
            inside = (b1 >= -.02) & (b2 >= -.02) & (b1 + b2 <= 1.02)
            k = np.clip(vals[0] + b1 * (vals[1] - vals[0]) + b2 * (vals[2] - vals[0]), 0, 1)[inside]
            ys, xs = gy[inside], gx[inside]
            img[ys, xs, :3] = img[ys, xs, :3] * (1 - k[:, None]) + np.array(colour) * k[:, None]
    mat = M.skin(cid, M.image_from_array(f"{cid}_skin", img))
    me.materials.clear(); me.materials.append(mat)
    for p in me.polygons:
        p.material_index = 0


def clear_face(hair, J):
    """Cut fringe strands that hang over the eyes: the face must stay readable."""
    eye = J["eye.L"][0]
    co = R.mesh_co(hair.data)
    over = (co[:, 1] < eye.y + .03) & (co[:, 2] < eye.z + .028) & (np.abs(co[:, 0]) < abs(eye.x) + .024)
    if over.any():
        bm = bmesh.new(); bm.from_mesh(hair.data); bm.verts.ensure_lookup_table()
        bmesh.ops.delete(bm, geom=[bm.verts[i] for i in np.flatnonzero(over)], context="VERTS")
        bm.to_mesh(hair.data); bm.free()


def surface_materials(cid, ch, parts):
    look = ch["look"]
    seed = np.random.default_rng(sum(map(ord, cid)))             # deterministic grey strands

    def strands(name, kind, folder, colour, grey):
        a = M.pixels(R.asset(kind, folder, "png") if kind != "hair" else _diffuse(folder))
        lum = a[:, :, :3] @ (.3, .6, .1)
        lum = np.clip(lum / max(float(np.median(lum[a[:, :, 3] > .5])), .05), .35, 2.2)
        rgb = np.array([int(colour[i:i + 2], 16) / 255 for i in (1, 3, 5)])
        a[:, :, :3] = np.clip(rgb[None, None] * lum[:, :, None], 0, 1)
        if grey:
            h, w = lum.shape
            cols = np.repeat(seed.random(w // 3 + 1), 3)[:w]
            g = np.where(cols < grey, .45, 0)[None, :, None]
            a[:, :, :3] = a[:, :, :3] * (1 - g) + np.clip(lum[:, :, None] * .6, 0, 1) * g
        return M.textured(cid, name, M.image_from_array(f"{cid}_{name}", a), rough=.45, alpha=True)

    def _set(o, mat):
        o.data.materials.clear(); o.data.materials.append(mat)
        for p in o.data.polygons:
            p.material_index, p.use_smooth = 0, True

    _set(parts["hair"], strands("hair", "hair", look["hair"], look["hair_color"], look.get("grey", 0)))
    _set(parts["brows"], strands("brows", "eyebrows", look["brows"], look["hair_color"], look.get("grey", 0) * .5))
    _set(parts["lashes"], strands("lashes", "eyelashes", "eyelashes01", "#0B0908", 0))
    eye = M.pixels(R.os.path.join(R.data_dir(), "eyes", "materials", "brown_eye.png"))
    r, g, b = eye[:, :, 0], eye[:, :, 1], eye[:, :, 2]
    iris = (r > b * 1.25) & (r < .75)
    tint = np.array([int(look["iris"][i:i + 2], 16) / 255 for i in (1, 3, 5)])
    lum = eye[:, :, :3] @ (.3, .6, .1)
    eye[iris, :3] = np.clip(tint * (lum[iris] / max(float(np.median(lum[iris])), .05))[:, None], 0, 1)
    _set(parts["eyes"], M.textured(cid, "eyes", M.image_from_array(f"{cid}_eyes", eye), rough=.05, coat=1.0, alpha=True))
    _set(parts["teeth"], M.solid(cid, "teeth", "#D9CDB4", rough=.25, coat=.3))
    _set(parts["tongue"], M.solid(cid, "tongue", "#9A4F52", rough=.35, coat=.3))


def _diffuse(folder):
    import glob, os
    hit = sorted(glob.glob(os.path.join(R.data_dir(), "hair", folder, "*diffuse*.png")))
    return hit[0] if hit else R.asset("hair", folder, "png")


# ---------------------------------------------------------------- props
def _obj(name, bm, mat):
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free()
    o = bpy.data.objects.new(name, me); bpy.context.scene.collection.objects.link(o)
    me.materials.append(mat)
    return o


def box(name, mat, size, at, rot=None):
    bm = bmesh.new(); bm.loops.layers.uv.new("UVMap")
    bmesh.ops.create_cube(bm, size=1, calc_uvs=True)
    m = Matrix.Translation(Vector(at)) @ (rot or Matrix.Identity(4)) @ Matrix.Diagonal((*size, 1))
    bm.transform(m)
    return _obj(name, bm, mat)


def tube(name, mat, points, radius, sides=8, closed=False):
    bm = bmesh.new(); uv = bm.loops.layers.uv.new("UVMap")
    pts = [Vector(p) for p in points]
    rings = []
    for i, p in enumerate(pts):
        a, b = pts[i - 1] if (i or closed) else p, pts[(i + 1) % len(pts)] if (i < len(pts) - 1 or closed) else p
        d = (b - a).normalized()
        u = d.orthogonal().normalized()
        if rings:                                                # keep the frame from twisting
            prev = (rings[-1][0].co - pts[i - 1])
            u = (prev - d * prev.dot(d)).normalized()
        v = d.cross(u)
        rings.append([bm.verts.new(p + (u * math.cos(k / sides * math.tau) + v * math.sin(k / sides * math.tau)) * radius) for k in range(sides)])
    n = len(rings)
    for i in range(n if closed else n - 1):
        for k in range(sides):
            f = bm.faces.new((rings[i][k], rings[i][(k + 1) % sides], rings[(i + 1) % n][(k + 1) % sides], rings[(i + 1) % n][k]))
            f.smooth = True
            for lp, (s, t) in zip(f.loops, ((i, k), (i, k + 1), (i + 1, k + 1), (i + 1, k))):
                lp[uv].uv = (s / n, t / sides)
    return _obj(name, bm, mat)


def ring(center, axis, radius, n=24, start=0.0):
    a = Vector(axis).normalized(); u = a.orthogonal().normalized(); v = a.cross(u)
    return [Vector(center) + (u * math.cos(start + k / n * math.tau) + v * math.sin(start + k / n * math.tau)) * radius for k in range(n)]


def _join(name, objs):
    bpy.ops.object.select_all(action="DESELECT")
    for o in objs:
        o.select_set(True)
    bpy.context.view_layer.objects.active = objs[0]
    if len(objs) > 1:
        bpy.ops.object.join()
    objs[0].name = name
    return objs[0]


def props(cid, ch, body_cloud, rig, J):
    """body_cloud: (n,3) of every outer surface, used to keep props outside the clothes."""
    head = lambda b: Vector(J[b][0]); tail = lambda b: Vector(J[b][1])
    P = body_cloud

    def front(x, z, pad=.006):
        near = P[(np.abs(P[:, 0] - x) < .02) & (np.abs(P[:, 2] - z) < .02)]
        return float(near[:, 1].min()) - pad if len(near) else -.1

    mat = lambda n, c, **kw: M.solid(cid, n, c, **kw)
    eyes = [head("eye.L"), head("eye.R")]
    face_y = front(eyes[0].x, eyes[0].z, .012)
    out = []

    def frames(kind, colour):
        parts = []
        for e in eyes:
            c = Vector((e.x, face_y, e.z - .002))
            if kind == "square":
                w, h = .025, .017
                pts = [c + Vector((sx * w, 0, sz * h)) for sx, sz in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
            else:
                pts = ring(c, (0, 1, 0), .022 if kind == "thin" else .021)
            parts.append(tube("rim", mat("frame", colour, rough=.3, metal=.8), pts, .0016 if kind == "square" else .0009, closed=True))
        m = mat("frame", colour, rough=.3, metal=.8)
        parts.append(tube("bridge", m, [(eyes[1].x + .021, face_y, eyes[0].z), (0, face_y - .004, eyes[0].z + .004), (eyes[0].x - .021, face_y, eyes[0].z)], .0009))
        for e, sx in zip(eyes, (1, -1)):
            parts.append(tube("temple", m, [(e.x + sx * .023, face_y, e.z), (sx * .078, e.y + .03, e.z + .002), (sx * .08, e.y + .085, e.z - .012)], .0009))
        return _join(f"{cid}_glasses", parts)

    for p in ch["look"]["props"]:
        if p.startswith("glasses"):
            kind = p.split("_")[1]
            o = frames(kind, "#909499" if kind == "chain" else "#1C1C1E"); bone = "DEF-spine.006"
            out.append((o, bone))
            if kind == "chain":
                e = eyes[0]
                chest_y = front(0, head("spine.003").z, .004)
                pts = [(e.x + .04, e.y + .08, e.z - .01), (.085, e.y + .05, e.z - .09), (.075, chest_y + .04, head("spine.005").z - .04),
                       (.02, chest_y, head("spine.003").z + .02), (-.02, chest_y, head("spine.003").z + .02),
                       (-.075, chest_y + .04, head("spine.005").z - .04), (-.085, e.y + .05, e.z - .09), (-e.x - .04, e.y + .08, e.z - .01)]
                out.append((tube(f"{cid}_chain", mat("chain", "#909499", rough=.25, metal=1), pts, .0012), "DEF-spine.006"))
        elif p == "lanyard":
            z0, z1 = head("spine.005").z - .015, head("spine.002").z
            m = mat("lanyard", ch["data"]["wardrobe"]["lanyard_2291"], rough=.9)
            left = [(.062, front(.062, z0 - .02), z0), (.04, front(.04, z0 - .09), z0 - .09), (.006, front(0, z1 + .06), z1 + .06)]
            strap = tube("strap", m, left + [(-x, y, z) for x, y, z in reversed(left)], .004)
            card = box("card", mat("badge", "#E9E6DE", rough=.35), (.055, .004, .08), (0, front(0, z1 + .01, .008), z1 + .01))
            stripe = box("stripe", m, (.055, .005, .018), (0, front(0, z1 + .01, .009), z1 + .036))
            txt = bpy.data.curves.new("n", "FONT"); txt.body, txt.size, txt.align_x = "No. 2291", .012, "CENTER"
            t = bpy.data.objects.new("no", txt); bpy.context.scene.collection.objects.link(t)
            t.location, t.rotation_euler = (0, front(0, z1 + .01, .012), z1), (math.pi / 2, 0, 0)
            bpy.ops.object.select_all(action="DESELECT"); t.select_set(True); bpy.context.view_layer.objects.active = t
            bpy.ops.object.convert(target="MESH"); bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
            t.data.materials.clear(); t.data.materials.append(mat("ink", "#141416", rough=.6))
            if not t.data.uv_layers:
                t.data.uv_layers.new(name="UVMap")
            out.append((_join(f"{cid}_lanyard", [strap, card, stripe, t]), "DEF-spine.003"))
        elif p.startswith("watch"):
            a, b = head("forearm.L"), head("hand.L")
            axis = (b - a).normalized(); c = a.lerp(b, .9)
            near = P[np.linalg.norm(P - np.array(c), axis=1) < .06]
            dist = np.linalg.norm(np.cross(near - np.array(c), np.array(axis)), axis=1)[np.abs((near - np.array(c)) @ np.array(axis)) < .012]
            rad = float(np.percentile(dist, 70)) + .002
            metal = mat("watch_metal", "#B8B4AA" if p == "watch_old" else "#C9A961", rough=.25, metal=1)
            band = tube("band", mat("watch_band", "#2A1C12", rough=.5) if p == "watch_old" else metal, ring(c, axis, rad), .0035, closed=True)
            out_dir = Vector((1, 0, 0)); out_dir = (out_dir - axis * out_dir.dot(axis)).normalized()
            face_c = c + out_dir * (rad + .002)
            dial = tube("case", metal, ring(face_c, out_dir, .015), .0035, closed=True)
            disc = box("dial", mat("watch_dial", "#E8E2D0", rough=.08, coat=1), (.003, .024, .024), face_c,
                       Vector((1, 0, 0)).rotation_difference(out_dir).to_matrix().to_4x4())
            out.append((_join(f"{cid}_watch", [band, dial, disc]), "DEF-forearm.L.001"))
        elif p == "signet_ring":
            a, b = head("f_ring.01.L"), tail("f_ring.01.L")
            axis = (b - a).normalized(); c = a.lerp(b, .6)
            m = mat("signet_gold", "#B5974E", rough=.22, metal=1)
            r = tube("ring", m, ring(c, axis, .0102), .0017, closed=True)
            up = Vector((1, 0, 0)); up = (up - axis * up.dot(axis)).normalized()
            top = box("seal", m, (.0035, .008, .008), c + up * .0115, Vector((1, 0, 0)).rotation_difference(up).to_matrix().to_4x4())
            out.append((_join(f"{cid}_signet", [r, top]), "DEF-f_ring.01.L"))
        elif p == "lighter":
            c = head("hand.R").lerp(tail("hand.R"), .75) + Vector((.022, -.012, -.012))
            m = mat("lighter_steel", "#A9A69E", rough=.28, metal=1)
            out.append((_join(f"{cid}_lighter", [box("case", m, (.037, .014, .038), c), box("lid", m, (.037, .015, .019), c + Vector((0, 0, .03)))]), "DEF-hand.R"))
        elif p == "bottle":
            h = head("hand.R").lerp(tail("hand.R"), .8) + Vector((-.01, -.045, -.04))
            body_ = tube("bottle", mat("bottle", "#7FA6B8", rough=.08, coat=1, alpha=.55), [h + Vector((0, 0, z)) for z in (-.085, -.084, .085, .086)], .033, sides=20)
            cap = tube("cap", mat("bottle_cap", "#2B2E33", rough=.4), [h + Vector((0, 0, z)) for z in (.086, .11)], .018, sides=16)
            out.append((_join(f"{cid}_bottle", [body_, cap]), "DEF-hand.R"))
        elif p == "evidence_bag":
            h = tail("hand.L") + Vector((.01, -.02, -.07))
            bag = box("bag", mat("bag_plastic", "#DCE3E8", rough=.06, coat=1, alpha=.4), (.012, .11, .15), h)
            seal = box("seal", mat("bag_seal", "#E8462E", rough=.4), (.014, .112, .022), h + Vector((0, 0, .066)))
            item = box("item", mat("bag_item", "#EDE8DA", rough=.8), (.003, .06, .08), h + Vector((0, 0, -.015)))
            out.append((_join(f"{cid}_evidence_bag", [bag, seal, item]), "DEF-hand.L"))
        elif p == "clipboard":
            h = tail("hand.L") + Vector((.005, -.05, -.06))
            board = box("board", mat("clip_board", "#5B4330", rough=.6), (.008, .22, .30), h)
            paper = box("paper", mat("clip_paper", "#F1EEE6", rough=.8), (.002, .2, .27), h + Vector((.006, 0, -.005)))
            clip = box("clip", mat("clip_metal", "#8E9096", rough=.3, metal=1), (.016, .08, .025), h + Vector((.004, 0, .14)))
            out.append((_join(f"{cid}_clipboard", [board, paper, clip]), "DEF-hand.L"))
        elif p == "sling_bag":
            m = mat("sling_bag", ch["data"]["wardrobe"]["sling_bag"], rough=.75)
            z = head("spine").z
            side = float(P[(np.abs(P[:, 2] - z) < .03) & (np.abs(P[:, 0]) < .24)][:, 0].min())
            bag = box("bag", m, (.08, .22, .18), (side - .04, -.02, z))
            sh = head("spine.003").z
            strap = tube("strap", m, [(side - .03, front(-.14, z + .1), z + .09), (-.06, front(-.06, z + .22), z + .22),
                                      (.04, front(.04, sh + .04), sh + .04), (.09, front(.09, sh + .1), sh + .11),
                                      (.09, .09, sh + .08), (-.04, .12, z + .2), (side - .03, .03, z + .09)], .008, sides=6)
            out.append((_join(f"{cid}_sling_bag", [bag, strap]), "DEF-spine"))
        else:
            raise KeyError(p)
    for o, bone in out:
        R.attach(o, rig, bone)
    return [o for o, _ in out]
