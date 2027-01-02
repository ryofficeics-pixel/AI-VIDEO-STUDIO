"""MPFB2 human -> exact height, Rigify rig with face and fingers, required viseme/expression shape keys."""
import glob, importlib, json, math, os
import addon_utils, bpy, bmesh
import numpy as np
from mathutils import Vector, kdtree
import materials_pbr as M
from common import Fail, MPFB_MIN

SHAPES = {  # required key -> MPFB face units / visemes
    "A": {"viseme_aa": 1, "jawOpen": .3}, "I": {"viseme_I": 1}, "U": {"viseme_U": 1}, "E": {"viseme_E": 1},
    "O": {"viseme_O": 1, "jawOpen": .15},
    "Blink_L": {"eyeBlinkLeft": 1}, "Blink_R": {"eyeBlinkRight": 1},
    "Frown": {"mouthFrownLeft": 1, "mouthFrownRight": 1},
    "Smile": {"mouthSmileLeft": 1, "mouthSmileRight": 1, "cheekSquintLeft": .3, "cheekSquintRight": .3},
    "Angry": {"browDownLeft": 1, "browDownRight": 1, "noseSneerLeft": .4, "noseSneerRight": .4, "mouthPressLeft": .5, "mouthPressRight": .5},
    "Suspicious": {"browDownLeft": .7, "browOuterUpRight": .6, "eyeSquintLeft": .6, "eyeSquintRight": .6},
    "Shocked": {"browInnerUp": 1, "browOuterUpLeft": .8, "browOuterUpRight": .8, "eyeWideLeft": 1, "eyeWideRight": 1, "jawOpen": .4},
    "Tired": {"eyeBlinkLeft": .35, "eyeBlinkRight": .35, "browInnerUp": .2, "mouthFrownLeft": .2, "mouthFrownRight": .2},
    "Fearful": {"browInnerUp": 1, "eyeWideLeft": .7, "eyeWideRight": .7, "mouthStretchLeft": .6, "mouthStretchRight": .6, "jawOpen": .15},
}


def _mpfb_module():
    """MPFB2 may come from any extension repository (blender_org online, user_default from a zip)."""
    return next((m for m in addon_utils.modules() if m.__name__.startswith("bl_ext.") and m.__name__.endswith(".mpfb")), None)


def service(name, cls):
    return getattr(importlib.import_module(f"{_mpfb_module().__name__}.services.{name}"), cls)


def mpfb_version():
    mod = _mpfb_module()
    if not mod:
        return None
    import tomllib
    with open(os.path.join(os.path.dirname(mod.__file__), "blender_manifest.toml"), "rb") as f:
        return tomllib.load(f)["version"]


def enable():
    addon_utils.enable("rigify", default_set=True)
    v = mpfb_version()
    if not v:
        raise Fail("MPFB2 is not installed. Blender > Edit > Preferences > Get Extensions > 'MPFB' (2.0.18+). See blender_cli/README.md")
    if tuple(int(n) for n in v.split(".")[:3]) < MPFB_MIN:
        raise Fail(f"MPFB2 {v} is too old; 2.0.18+ required")
    addon_utils.enable(_mpfb_module().__name__, default_set=True)
    return v


def data_dir():
    return bpy.utils.extension_path_user(_mpfb_module().__name__, path="data", create=True)


def asset(kind, name, ext="mhclo"):
    hit = sorted(glob.glob(os.path.join(data_dir(), kind, name, f"*.{ext}")))
    if not hit:
        raise Fail(f"MPFB asset missing: {kind}/{name}/*.{ext} under {data_dir()}. Install the CC0 asset packs (blender_cli/README.md)")
    return hit[0]


def missing_assets(cfg):
    need = [("eyes", "high-poly"), ("teeth", "teeth_base"), ("tongue", "tongue01"), ("eyelashes", "eyelashes01")]
    for c in cfg["characters"].values():
        need += [("skins", c["look"]["skin"]), ("hair", c["look"]["hair"]), ("eyebrows", c["look"]["brows"])]
    out = [f"{k}/{n}" for k, n in sorted(set(need)) if not os.path.isdir(os.path.join(data_dir(), k, n))]
    for kind in ("faceunits", "visemes"):
        if not glob.glob(os.path.join(data_dir(), "targets", kind, "*.target*")):
            out.append(f"targets/{kind}")
    return out


def key_co(block, n):
    a = np.empty(n * 3, np.float32); block.data.foreach_get("co", a); return a.reshape(n, 3)


def mesh_co(me):
    a = np.empty(len(me.vertices) * 3, np.float32); me.vertices.foreach_get("co", a); return a.reshape(-1, 3)


def group_mask(o, name):
    gi = o.vertex_groups[name].index
    return np.array([any(g.group == gi and g.weight > .5 for g in v.groups) for v in o.data.vertices])


def build_human(cid, ch, shared):
    """Returns (body, parts{name: obj}, rig, info). Everything is in metres, transforms applied, feet at z=0."""
    HumanService = service("humanservice", "HumanService")
    TargetService = service("targetservice", "TargetService")
    data, look = ch["data"], ch["look"]
    macro = TargetService.get_default_macro_info_dict()
    macro.update(gender=1.0 if data["gender"] == "male" else 0.0, age=min(1.0, .5 + (data["age"] - 25) / 130),
                 muscle=look["muscle"], weight=look["weight"], proportions=look["proportions"])
    macro["race"] = dict(shared["race"])
    body = HumanService.create_human(macro_detail_dict=macro)
    body.name = f"{cid}_body"
    # bake the macro shape so that every later measurement sees what is rendered
    body.shape_key_add(name="baked", from_mix=True)
    baked = key_co(body.data.shape_keys.key_blocks["baked"], len(body.data.vertices))
    body.shape_key_clear()
    body.data.vertices.foreach_set("co", baked.ravel()); body.data.update()
    meta = HumanService.add_builtin_rig(body, "rigify.human_toes")

    parts = {}
    for name, kind, folder, atype in (("eyes", "eyes", "high-poly", "Eyes"), ("lashes", "eyelashes", "eyelashes01", "Eyelashes"),
                                      ("teeth", "teeth", "teeth_base", "Teeth"), ("tongue", "tongue", "tongue01", "Tongue"),
                                      ("brows", "eyebrows", look["brows"], "Eyebrows"), ("hair", "hair", look["hair"], "Hair")):
        o = HumanService.add_mhclo_asset(asset(kind, folder), body, asset_type=atype, material_type="GAMEENGINE", subdiv_levels=0,
                                         set_up_rigging=False, interpolate_weights=False, import_subrig=False, import_weights=False)
        o.name = f"{cid}_{name}"
        parts[name] = o

    # ---- shape keys
    n = len(body.data.vertices)
    body.shape_key_add(name="Basis", from_mix=False)
    loaded = {}
    for kind in ("faceunits", "visemes"):
        for p in sorted(glob.glob(os.path.join(data_dir(), "targets", kind, "*.target*"))):
            nm = os.path.basename(p).split(".")[0]
            loaded[nm] = TargetService.load_target(body, p, weight=0.0, name=nm)
    basis = key_co(body.data.shape_keys.key_blocks["Basis"], n).copy()
    deltas = {}
    for key, mix in SHAPES.items():
        miss = [k for k in mix if k not in loaded]
        if miss:
            raise Fail(f"face targets missing for {key}: {miss}")
        deltas[key] = sum((key_co(loaded[k], n) - basis) * w for k, w in mix.items())
    body.shape_key_clear()

    # ---- exact height: measured on the skin, without helpers
    skin_v = group_mask(body, "body")
    co = mesh_co(body.data)
    zmin, zmax = co[skin_v, 2].min(), co[skin_v, 2].max()
    s = data["height_cm"] / 100 / float(zmax - zmin)
    shift = np.array((0, 0, -zmin), np.float32)
    fit = lambda a: (a + shift) * s
    for o in [body, *parts.values()]:
        for m in list(o.modifiers):
            if m.type in ("ARMATURE", "SUBSURF"):
                o.modifiers.remove(m)
        o.parent = None
        c = mesh_co(o.data)
        mw = np.array(o.matrix_world)
        c = c @ mw[:3, :3].T + mw[:3, 3]
        o.matrix_world.identity()
        if o.data.shape_keys:
            o.shape_key_clear()
        o.data.vertices.foreach_set("co", fit(c).astype(np.float32).ravel()); o.data.update()
    co = mesh_co(body.data)

    # the small assets have no targets of their own: each follows its own MakeHuman helper vertices
    def tree_of(*groups):
        mask = np.logical_or.reduce([group_mask(body, g) for g in groups])
        tree = kdtree.KDTree(int(mask.sum()))
        for i in np.flatnonzero(mask):
            tree.insert(co[i], int(i))
        tree.balance()
        return tree
    trees = {"lashes": tree_of("helper-l-eyelashes-1", "helper-l-eyelashes-2", "helper-r-eyelashes-1", "helper-r-eyelashes-2"),
             "teeth": tree_of("helper-upper-teeth", "helper-lower-teeth"), "tongue": tree_of("helper-tongue"), "brows": tree_of("body")}

    def add_keys(o, per_vertex):
        o.shape_key_add(name="Basis", from_mix=False)
        base = mesh_co(o.data)
        for key, d in per_vertex.items():
            k = o.shape_key_add(name=key, from_mix=False)
            k.data.foreach_set("co", (base + d).astype(np.float32).ravel())
            k.value = 0

    add_keys(body, {k: d * s for k, d in deltas.items()})
    for name in ("lashes", "teeth", "tongue", "brows"):
        o = parts[name]
        near = [trees[name].find_n(p, 4) for p in mesh_co(o.data)]
        idx = np.array([[i for _, i, _ in f] for f in near])
        w = 1 / (np.array([[d for _, _, d in f] for f in near]) + 1e-5)
        w /= w.sum(1, keepdims=True)
        add_keys(o, {k: (d[idx] * s * w[:, :, None]).sum(1) for k, d in deltas.items()})

    # ---- rig: scale the metarig to the mesh, then generate
    mw = np.array(meta.matrix_world)
    meta.parent = None
    meta.data.transform(meta.matrix_world); meta.matrix_world.identity()
    from mathutils import Matrix
    meta.data.transform(Matrix.Scale(s, 4) @ Matrix.Translation(Vector(shift.tolist())))
    joints = {b.name: (b.head_local.copy(), b.tail_local.copy()) for b in meta.data.bones}
    bpy.ops.object.select_all(action="DESELECT")
    meta.select_set(True); bpy.context.view_layer.objects.active = meta
    before = set(bpy.data.objects)
    bpy.ops.pose.rigify_generate()
    new = [o for o in set(bpy.data.objects) - before if o.type == "ARMATURE"]
    if not new:
        raise Fail("Rigify did not generate a rig")
    rig = new[0]
    rig.name = f"{cid}_rig"
    bpy.data.objects.remove(meta)
    deform = {b.name for b in rig.data.bones if b.use_deform}
    for g in list(body.vertex_groups):
        if g.name not in deform and "DEF-" + g.name in deform:
            g.name = "DEF-" + g.name
    for i, w in enumerate(ch_widgets(rig)):
        bpy.data.objects.remove(w)
    info = {"joints": joints, "skin_mask": skin_v, "height_m": data["height_cm"] / 100, "mpfb_scale": s}
    return body, parts, rig, info


def ch_widgets(rig):
    """Bone widgets are viewport helpers; drop them so the asset holds only the character."""
    shapes = {pb.custom_shape for pb in rig.pose.bones if pb.custom_shape}
    for pb in rig.pose.bones:
        pb.custom_shape = None
    return shapes


def attach(o, rig, bone=None):
    """Parent to the rig with an armature modifier; `bone` gives the whole object one full weight."""
    if bone:
        if bone not in rig.data.bones:
            raise Fail(f"rig has no bone {bone}")
        o.vertex_groups.clear()
        o.vertex_groups.new(name=bone).add(range(len(o.data.vertices)), 1.0, "REPLACE")
    for m in list(o.modifiers):
        o.modifiers.remove(m)
    m = o.modifiers.new("rig", "ARMATURE"); m.object = rig
    o.parent = rig
    o.matrix_parent_inverse.identity()


def skin_parts(parts, rig):
    co = mesh_co(parts["eyes"].data)
    attach(parts["eyes"], rig, "DEF-eye.L")
    o = parts["eyes"]
    o.vertex_groups.clear()
    for side, mask in (("L", co[:, 0] > 0), ("R", co[:, 0] <= 0)):
        o.vertex_groups.new(name=f"DEF-eye.{side}").add(np.flatnonzero(mask).tolist(), 1.0, "REPLACE")
    for name in ("lashes", "brows", "hair"):
        attach(parts[name], rig, "DEF-spine.006")
    t = mesh_co(parts["teeth"].data)
    attach(parts["teeth"], rig, "DEF-teeth.T")
    o = parts["teeth"]
    o.vertex_groups.clear()
    low = t[:, 2] < (t[:, 2].min() + t[:, 2].max()) / 2
    o.vertex_groups.new(name="DEF-teeth.T").add(np.flatnonzero(~low).tolist(), 1.0, "REPLACE")
    o.vertex_groups.new(name="DEF-teeth.B").add(np.flatnonzero(low).tolist(), 1.0, "REPLACE")
    attach(parts["tongue"], rig, "DEF-tongue")


def normalise_weights(o, rig):
    """Keep only deform groups and make each vertex sum to 1. Vertices with no weight follow the nearest weighted one."""
    deform = {b.name for b in rig.data.bones if b.use_deform}
    for g in list(o.vertex_groups):
        if g.name not in deform:
            o.vertex_groups.remove(g)
    me = o.data
    weights = [{g.group: g.weight for g in v.groups if g.weight > 1e-5} for v in me.vertices]
    good = [i for i, w in enumerate(weights) if w]
    if not good:
        raise Fail(f"{o.name}: no skin weights at all")
    tree = kdtree.KDTree(len(good))
    for i in good:
        tree.insert(me.vertices[i].co, i)
    tree.balance()
    for i, w in enumerate(weights):
        w = w or weights[tree.find(me.vertices[i].co)[1]]
        total = sum(w.values())
        for gi, val in w.items():
            o.vertex_groups[gi].add([i], val / total, "REPLACE")
