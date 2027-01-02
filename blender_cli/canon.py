"""Approved (canon) characters: the owner-approved mesh, UVs, textures and body weights, unchanged,
on a new Rigify rig with finger chains, plus the spec's viseme/expression keys mixed from the approved ones."""
import json, math, os, tempfile
import addon_utils, bmesh, bpy
import numpy as np
from mathutils import Vector, kdtree
import rig_and_face as R
from common import HERE, Fail

FINGER_NAMES = ("f_index", "f_middle", "f_ring", "f_pinky")


def available(cid):
    return os.path.exists(os.path.join(HERE, "canon", f"{cid}.npz"))


def load(cid):
    path = os.path.join(HERE, "canon", f"{cid}.npz")
    if not os.path.exists(path):
        raise Fail(f"approved data missing: {path}")
    d = dict(np.load(path))
    return d, json.loads(d["meta"].tobytes())


def _mesh(name, co, faces):
    me = bpy.data.meshes.new(name)
    me.from_pydata([tuple(map(float, p)) for p in co], [], faces)
    o = bpy.data.objects.new(name, me); bpy.context.scene.collection.objects.link(o)
    for p in me.polygons:
        p.use_smooth = True
    return o


def _body(cid, d, meta):
    lv, start, total = d["loop_vert"], d["poly_start"], d["poly_total"]
    o = _mesh(f"{cid}_body", d["co"], [lv[s:s + t].tolist() for s, t in zip(start, total)])
    me = o.data
    if len(me.loops) != len(lv):
        raise Fail(f"{cid}: loop count changed while rebuilding the approved mesh")
    for key, val in d.items():
        if key.startswith("uv_"):
            me.uv_layers.new(name=key[3:]).data.foreach_set("uv", val.ravel())
        elif key.startswith("attr_"):
            me.attributes.new(key[5:], "FLOAT", "POINT").data.foreach_set("value", val)
    mat = bpy.data.materials.new(f"{cid}__canon"); mat.use_nodes = True
    nt = mat.node_tree; nt.nodes.clear()
    nodes = {}
    tmp = tempfile.mkdtemp()
    for n in meta["nodes"]:
        node = nt.nodes.new(n["type"])
        for k, v in n["props"].items():
            setattr(node, k, v)
        if "image" in n:
            p = os.path.join(tmp, n["image"])
            with open(p, "wb") as f:
                f.write(d[f"image_{n['image']}"].tobytes())
            node.image = bpy.data.images.load(p)
            node.image.name = f"{cid}_{n['image']}"
            node.image.pack()
        nodes[n["name"]] = node
    sock = lambda coll, ident: next(s for s in coll if s.identifier == ident)
    for n in meta["nodes"]:
        for ident, v in n["inputs"].items():
            s = next((s for s in nodes[n["name"]].inputs if s.identifier == ident), None)
            if s is not None:
                s.default_value = v
    for a, ao, b, bi in meta["links"]:
        nt.links.new(sock(nodes[a].outputs, ao), sock(nodes[b].inputs, bi))
    me.materials.append(mat)
    return o


# ------------------------------------------------------------------ shape keys
def _keys(o, d, mouth_co):
    base = d["key_Basis"]
    delta = lambda n: d[f"key_{n}"] - base
    x, y, z = base.T
    half = (mouth_co[:, 0].max() - mouth_co[:, 0].min()) / 2
    mid_x, mid_z = (mouth_co[:, 0].max() + mouth_co[:, 0].min()) / 2, mouth_co[:, 2].max() - .003
    front = y < mouth_co[:, 1].min() + .04
    side = np.sign(x - mid_x)
    corner = np.exp(-(((np.abs(x - mid_x) - half) / .016) ** 2 + ((z - mid_z) / .013) ** 2)) * front

    def corners(up, out):
        v = np.zeros_like(base); v[:, 2] = up * corner; v[:, 0] = out * corner * side
        return v
    o_, w_, r_, fr, br = delta("open"), delta("wide"), delta("round"), delta("frown"), delta("brow_up")
    bl, brt = delta("blink.L"), delta("blink.R")
    mixes = {
        "A": o_, "I": w_ + .25 * o_, "U": r_ + .2 * o_, "E": .7 * w_ + .45 * o_, "O": .8 * r_ + .7 * o_,
        "Blink_L": bl, "Blink_R": brt,
        "Frown": fr + corners(-.0052, 0), "Smile": .4 * w_ + corners(.0075, .0035),
        "Angry": 1.3 * fr + corners(-.0012, .0012), "Suspicious": .7 * fr + .3 * (bl + brt) + br * (x > 0)[:, None],
        "Shocked": 1.2 * br + .7 * o_, "Tired": .35 * (bl + brt) + .25 * fr + corners(-.0015, 0),
        "Fearful": br + .5 * fr + .6 * w_ + .25 * o_,
    }
    o.shape_key_add(name="Basis", from_mix=False)
    for name in R.SHAPES:
        k = o.shape_key_add(name=name, from_mix=False)
        k.data.foreach_set("co", (base + mixes[name]).astype(np.float32).ravel())
        k.value = 0


# ------------------------------------------------------------------ hands
def _finger_joints(co, hand_w, wrist, knuckle_hint, sx):
    """Joint positions (4 per chain) for thumb and four fingers, measured on the approved mesh."""
    m = (hand_w > .5)
    pts = co[m]
    axis = knuckle_hint - wrist; axis /= np.linalg.norm(axis)
    u = (pts - wrist) @ axis
    length = float(u.max())
    inward = (pts[:, 0] - wrist[0]) * -sx                        # towards the body
    low = u > .38 * length
    thumb_pool = pts[low & (u < .82 * length)]
    tip = thumb_pool[np.argmax((thumb_pool[:, 0] - wrist[0]) * -sx)]
    base = wrist + axis * .22 * length
    base[0] += (tip[0] - base[0]) * .25; base[1] += (tip[1] - base[1]) * .6
    chains = {"thumb": [base + (tip - base) * t for t in (0, .42, .73, 1)]}
    fingers = pts[(u > .70 * length) & ((inward < (tip[0] - wrist[0]) * -sx - .012))]
    if len(fingers) < 40:
        raise Fail("hand mesh too small to place finger bones")
    lo, hi = np.percentile(fingers[:, 1], (2, 98))
    step = (hi - lo) / 4
    for i, name in enumerate(FINGER_NAMES):                      # index is the front-most (-y) finger
        cy = lo + step * (i + .5)
        band = pts[(np.abs(pts[:, 1] - cy) < step * .75) & (u > .45 * length) & (inward < (tip[0] - wrist[0]) * -sx - .008)]
        bu = (band - wrist) @ axis
        top = float(bu.max())
        joints = []
        for t in (.52, .70, .85, .98):
            ring = band[np.abs(bu - top * t) < .008]
            if not len(ring):
                ring = band[np.argsort(np.abs(bu - top * t))[:8]]
            c = ring.mean(0); c[1] = (c[1] + cy) / 2
            joints.append(c)
        chains[name] = joints
    return chains


def _seg_dist(p, a, b):
    ab = b - a
    t = np.clip(((p - a) @ ab) / max(ab @ ab, 1e-12), 0, 1)
    return np.linalg.norm(p - a - t[:, None] * ab, axis=1)


# ------------------------------------------------------------------ rig
def _metarig(B, chains):
    """Rigify human metarig without face bones, moved onto the approved skeleton."""
    bpy.ops.object.armature_human_metarig_add()
    meta = bpy.context.object
    head = lambda n: Vector(B[n][0]); tail = lambda n: Vector(B[n][1])
    for side in "LR":
        for name, joints in chains[side].items():
            root = f"{name}.01.{side}"
            meta.pose.bones[root].rigify_parameters.primary_rotation_axis = "X"
    bpy.ops.object.mode_set(mode="EDIT")
    eb = meta.data.edit_bones
    face = eb["face"]
    for b in [*face.children_recursive, face]:
        eb.remove(b)
    mid = lambda a, b: a.lerp(b, .5)
    p = [head("spine"), head("chest"), mid(head("chest"), head("chest2")), head("chest2"), head("neck"),
         mid(head("neck"), head("head")), head("head"), tail("head")]
    for i, name in enumerate(["spine", *[f"spine.{n:03d}" for n in range(1, 7)]]):
        eb[name].head, eb[name].tail = p[i], p[i + 1]
    for side, sx in (("L", 1), ("R", -1)):
        sh, el, wr = head(f"upperarm.{side}"), head(f"forearm.{side}"), head(f"hand.{side}")
        hip, knee, ankle, toe = head(f"thigh.{side}"), head(f"shin.{side}"), head(f"foot.{side}"), tail(f"foot.{side}")
        el = el + Vector((0, .012, 0)); knee = knee + Vector((0, -.012, 0))    # a slight bend tells IK which way
        ch = {k: [Vector(v.tolist()) for v in c] for k, c in chains[side].items()}
        eb[f"shoulder.{side}"].head, eb[f"shoulder.{side}"].tail = Vector((sx * .025, sh.y, sh.z)), sh
        eb[f"upper_arm.{side}"].head, eb[f"upper_arm.{side}"].tail = sh, el
        eb[f"forearm.{side}"].head, eb[f"forearm.{side}"].tail = el, wr
        eb[f"hand.{side}"].head, eb[f"hand.{side}"].tail = wr, ch["f_middle"][0]
        palm = Vector((-sx, 0, 0))
        for n, name in enumerate(FINGER_NAMES, 1):
            eb[f"palm.{n:02d}.{side}"].head = wr.lerp(ch[name][0], .15)
            eb[f"palm.{n:02d}.{side}"].tail = ch[name][0]
        for name, joints in ch.items():
            for j in range(3):
                b = eb[f"{name}.{j + 1:02d}.{side}"]
                b.head, b.tail = joints[j], joints[j + 1]
                b.align_roll(Vector((-sx, 1, 0)) if name == "thumb" else palm)   # +X rotation curls to the palm
        eb[f"pelvis.{side}"].head, eb[f"pelvis.{side}"].tail = p[0], hip + Vector((sx * .02, -.05, .09))
        chest = p[3]
        eb[f"breast.{side}"].head = Vector((sx * .09, chest.y, chest.z))
        eb[f"breast.{side}"].tail = Vector((sx * .09, chest.y - .1, chest.z))
        eb[f"thigh.{side}"].head, eb[f"thigh.{side}"].tail = hip, knee
        eb[f"shin.{side}"].head, eb[f"shin.{side}"].tail = knee, ankle
        eb[f"foot.{side}"].head, eb[f"foot.{side}"].tail = ankle, Vector((toe.x, toe.y + .03, .025))
        eb[f"toe.{side}"].head, eb[f"toe.{side}"].tail = eb[f"foot.{side}"].tail, Vector((toe.x, toe.y - .04, .022))
        eb[f"heel.02.{side}"].head = Vector((ankle.x - sx * .04, ankle.y + .04, .001))
        eb[f"heel.02.{side}"].tail = Vector((ankle.x + sx * .04, ankle.y + .04, .001))
    bpy.ops.object.mode_set(mode="OBJECT")
    return meta


def _weights(o, d, B, chains):
    """Approved 17-bone weights moved to the Rigify deform bones; only the hand weight is split over fingers."""
    co = d["co"]
    W = {}
    add = lambda n, w: W.__setitem__(n, W.get(n, 0) + w)
    w = lambda n: d.get(f"weight_{n}", np.zeros(len(co), np.float32))

    def split(old, first, second):
        a, b = np.array(B[old][0]), np.array(B[old][1])
        t = np.clip((((co - a) @ (b - a)) / ((b - a) @ (b - a)) - .3) / .4, 0, 1)
        t = t * t * (3 - 2 * t)
        add(first, w(old) * (1 - t)); add(second, w(old) * t)
    split("spine", "DEF-spine", "DEF-spine.001")
    add("DEF-spine.002", w("chest")); add("DEF-spine.003", w("chest2"))
    split("neck", "DEF-spine.004", "DEF-spine.005")
    add("DEF-spine.006", w("head"))
    for s in "LR":
        for old, new in (("upperarm", "upper_arm"), ("forearm", "forearm"), ("thigh", "thigh"), ("shin", "shin")):
            split(f"{old}.{s}", f"DEF-{new}.{s}", f"DEF-{new}.{s}.001")
        add(f"DEF-foot.{s}", w(f"foot.{s}"))
        hand = w(f"hand.{s}")
        idx = np.flatnonzero(hand > 0)
        pts = co[idx]
        wrist = np.array(B[f"hand.{s}"][0])
        names, dist = [], []
        for name, joints in chains[s].items():
            names.append(f"DEF-hand.{s}"); dist.append(_seg_dist(pts, wrist, joints[0]))
            for j in range(3):
                names.append(f"DEF-{name}.{j + 1:02d}.{s}"); dist.append(_seg_dist(pts, joints[j], joints[j + 1]))
        k = (np.stack(dist, 1) + 1e-4) ** -6.0
        k /= k.sum(1, keepdims=True)
        for c, name in enumerate(names):
            part = np.zeros(len(co)); part[idx] = k[:, c] * hand[idx]
            add(name, part)
    for name, val in W.items():
        idx = np.flatnonzero(val > 1e-4)
        if len(idx):
            g = o.vertex_groups.new(name=name)
            for i in idx:
                g.add([int(i)], float(val[i]), "REPLACE")


def _unweld_arms(o, B, chains):
    """Image-to-3D meshes weld a resting forearm/hand to the hip or coat. Below mid-forearm, split the surface
    where the limb's own volume ends and give each side only its own weights. Nothing moves at rest."""
    me = o.data
    co = np.array([v.co for v in me.vertices])
    limb = np.zeros(len(co), bool); zone = np.zeros(len(co), bool)
    for side, sx in (("L", 1), ("R", -1)):
        elbow, wrist = np.array(B[f"forearm.{side}"][0]), np.array(B[f"forearm.{side}"][1])
        start = elbow + (wrist - elbow) * .25
        for a, b in ((start, wrist), (wrist, np.array(chains[side]["f_middle"][0]))):
            d = _seg_dist(co, a, b)
            ab = b - a
            near = a + np.clip(((co - a) @ ab) / (ab @ ab), 0, 1)[:, None] * ab
            free = (d < .11) & ((co[:, 0] - near[:, 0]) * sx > .005)   # the outer side touches nothing
            radius = float(np.clip(np.percentile(d[free], 85), .028, .07)) if free.any() else .045
            limb |= d < radius * 1.08
        for joints in chains[side].values():
            for j in range(3):
                limb |= _seg_dist(co, joints[j], joints[j + 1]) < .019
        zone |= (co[:, 2] < start[2]) & (co[:, 0] * sx > 0)
    names = {g.index: g.name for g in o.vertex_groups}
    arm_re = ("DEF-upper_arm", "DEF-shoulder", "DEF-forearm", "DEF-hand", "DEF-thumb", "DEF-f_")
    body_re = ("DEF-thigh", "DEF-shin", "DEF-spine")
    cls = []
    for p in me.polygons:
        ids = list(p.vertices)
        cls.append(1 if limb[ids].mean() > .5 else -1)
    bm = bmesh.new(); bm.from_mesh(me)
    bm.faces.ensure_lookup_table(); bm.verts.index_update()
    seam = [e for e in bm.edges if len({cls[f.index] for f in e.link_faces}) > 1 and all(zone[v.index] for v in e.verts)]
    if seam:
        bmesh.ops.split_edges(bm, edges=seam)
    bm.to_mesh(me); bm.free(); me.update()
    side = np.zeros(len(me.vertices), int)
    co = np.array([v.co for v in me.vertices])
    for p, k in zip(me.polygons, cls):
        side[list(p.vertices)] = k
    low = np.zeros(len(co), bool)
    for s_, sx in (("L", 1), ("R", -1)):
        elbow, wrist = np.array(B[f"forearm.{s_}"][0]), np.array(B[f"forearm.{s_}"][1])
        low |= (co[:, 2] < (elbow + (wrist - elbow) * .25)[2]) & (co[:, 0] * sx > 0)

    def has(v, prefixes):
        return [g.group for g in v.groups if names[g.group].startswith(prefixes)]
    clean = [v.index for v in me.vertices if not has(v, arm_re)]
    tree = kdtree.KDTree(len(clean))
    for i in clean:
        tree.insert(me.vertices[i].co, i)
    tree.balance()
    hands = {s_: o.vertex_groups.get(f"DEF-hand.{s_}") for s_ in "LR"}
    for v in me.vertices:
        if not low[v.index]:
            continue
        drop = has(v, body_re if side[v.index] == 1 else arm_re)
        if not drop:
            continue
        if len(drop) < len(v.groups):
            for gi in drop:
                o.vertex_groups[gi].remove([v.index])
        else:                                                    # only wrong-side weights: replace them
            take = [(hands["L" if v.co.x > 0 else "R"].index, 1.0)] if side[v.index] == 1 else \
                   [(g.group, g.weight) for g in me.vertices[tree.find(v.co)[1]].groups]
            for gi in drop:
                o.vertex_groups[gi].remove([v.index])
            for gi, w in take:
                o.vertex_groups[gi].add([v.index], w, "REPLACE")
    _smooth_seams(o, names, co, low, B)
    return len(seam)


def _smooth_seams(o, names, co, low, B):
    """Relax weights around the top of the cut; vertices on opposite sides are no longer connected."""
    me = o.data
    top = min(B[f"forearm.{s}"][0][2] + (B[f"forearm.{s}"][1][2] - B[f"forearm.{s}"][0][2]) * .25 for s in "LR")
    band = (co[:, 2] > top - .12) & (co[:, 2] < top + .12)
    W = np.zeros((len(co), len(o.vertex_groups)), np.float64)
    for v in me.vertices:
        for g in v.groups:
            W[v.index, g.group] = g.weight
    W /= np.maximum(W.sum(1, keepdims=True), 1e-9)
    E = np.array([e.vertices[:] for e in me.edges])
    deg = np.maximum(np.bincount(E.ravel(), minlength=len(co)), 1)[:, None]
    for _ in range(60):
        acc = np.zeros_like(W)
        np.add.at(acc, E[:, 0], W[E[:, 1]]); np.add.at(acc, E[:, 1], W[E[:, 0]])
        W[band] = .4 * W[band] + .6 * (acc / deg)[band]
    for i in np.flatnonzero(band):
        for gi in [g.group for g in me.vertices[int(i)].groups]:
            o.vertex_groups[gi].remove([int(i)])
        for gi in np.flatnonzero(W[i] > 1e-3):
            o.vertex_groups[int(gi)].add([int(i)], float(W[i, gi]), "REPLACE")


def build_parts(cid, ch):
    """Returns (meshes, rig, height_m)."""
    addon_utils.enable("rigify", default_set=True)
    d, meta = load(cid)
    B = meta["bones"]
    body = _body(cid, d, meta)
    mouth = _mesh(f"{cid}_mouth", d["mouth_co"], d["mouth_faces"].tolist())
    mouth.data.uv_layers.new(name="UVMap")
    dark = bpy.data.materials.new(f"{cid}__mouth"); dark.use_nodes = True
    bsdf = dark.node_tree.nodes["Principled BSDF"]
    bsdf.inputs["Base Color"].default_value = meta["mouth_color"]; bsdf.inputs["Roughness"].default_value = .8
    mouth.data.materials.append(dark)
    extra = []
    if "glasses_co" in d:
        lv, total = d["glasses_loop_vert"], d["glasses_poly_total"]
        ends = np.cumsum(total)
        glasses = _mesh(f"{cid}_glasses", d["glasses_co"], [lv[e - t:e].tolist() for e, t in zip(ends, total)])
        glasses.data.uv_layers.new(name="UVMap")
        frame = bpy.data.materials.new(f"{cid}__frame"); frame.use_nodes = True
        b = frame.node_tree.nodes["Principled BSDF"]
        b.inputs["Base Color"].default_value = (.018, .018, .02, 1); b.inputs["Roughness"].default_value = .35
        glasses.data.materials.append(frame)
        extra.append(glasses)
    chains = {s: _finger_joints(d["co"], d[f"weight_hand.{s}"], np.array(B[f"hand.{s}"][0]), np.array(B[f"hand.{s}"][1]), sx)
              for s, sx in (("L", 1), ("R", -1))}
    metarig = _metarig(B, chains)
    before = set(bpy.data.objects)
    bpy.ops.object.select_all(action="DESELECT"); metarig.select_set(True); bpy.context.view_layer.objects.active = metarig
    bpy.ops.pose.rigify_generate()
    new = [o for o in set(bpy.data.objects) - before if o.type == "ARMATURE"]
    if not new:
        raise Fail("Rigify did not generate a rig")
    rig = new[0]; rig.name = f"{cid}_rig"
    bpy.data.objects.remove(metarig)
    for widget in R.ch_widgets(rig):
        bpy.data.objects.remove(widget)
    _weights(body, d, B, chains)
    _keys(body, d, d["mouth_co"])
    if ch.get("unweld"):                                         # only meshes whose arms are welded on
        print(f"{cid}: cut {_unweld_arms(body, B, chains)} edges welding arm to body")
    R.attach(body, rig)
    R.attach(mouth, rig, "DEF-spine.006")
    for o in extra:
        R.attach(o, rig, "DEF-spine.006")
    rig["kb_source"] = "approved"
    return [body, mouth, *extra], rig, ch["data"]["height_cm"] / 100
