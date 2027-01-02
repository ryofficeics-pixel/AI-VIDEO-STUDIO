"""Neutral three-point-light stills: turnaround, face and hand close-ups, height lineup."""
import math, os, sys, time
import bpy
from mathutils import Vector
import materials_pbr as M
import posing
from common import Fail, REPO

sys.path.insert(0, os.path.join(REPO, "tools", "scene3d"))
import render as farm                                            # noqa: E402  existing device auto-detect

PRESETS = {"draft": dict(samples=12, scale=50), "master": dict(samples=64, scale=100)}


def stage(preset):
    sc = bpy.context.scene
    sc.render.engine = "CYCLES"
    sc.cycles.samples, sc.cycles.use_denoising, sc.cycles.seed = PRESETS[preset]["samples"], True, 0
    sc.render.resolution_percentage = PRESETS[preset]["scale"]
    sc.view_settings.view_transform = "AgX"
    farm.device(sc)
    w = bpy.data.worlds.new("studio"); sc.world = w; w.use_nodes = True
    w.node_tree.nodes["Background"].inputs[0].default_value = (.18, .18, .19, 1)
    for name, energy, az, z, size in (("key", 90, -38, 2.4, 1.2), ("fill", 30, 55, 1.7, 2.0), ("rim", 110, 155, 2.5, .8)):
        L = bpy.data.lights.new(name, "AREA"); L.energy, L.size = energy, size
        o = bpy.data.objects.new(name, L); sc.collection.objects.link(o)
        a = math.radians(az)
        o.location = (math.sin(a) * 2.4, -math.cos(a) * 2.4, z)
        o.rotation_euler = (Vector((0, 0, 1.2)) - o.location).to_track_quat("-Z", "Y").to_euler()
    cam = bpy.data.objects.new("cam", bpy.data.cameras.new("cam")); sc.collection.objects.link(cam); sc.camera = cam
    return sc, cam


def shoot(sc, cam, path, target, dist, az, lens, w, h):
    a = math.radians(az)
    cam.location = Vector(target) + Vector((math.sin(a) * dist, -math.cos(a) * dist, 0))
    cam.rotation_euler = (math.radians(90), 0, a)
    cam.data.lens = lens
    sc.render.resolution_x, sc.render.resolution_y = w, h
    sc.render.filepath = path
    bpy.ops.render.render(write_still=True)


def _bone(rig, name):
    bpy.context.view_layer.update()
    return rig.matrix_world @ rig.pose.bones[name].head


def _silhouette(meshes):
    m = bpy.data.materials.new("silhouette"); m.use_nodes = True
    b = m.node_tree.nodes["Principled BSDF"]
    b.inputs["Base Color"].default_value = (0, 0, 0, 1); b.inputs["Specular IOR Level"].default_value = 0
    for o in meshes:
        for s in o.material_slots:
            s.material = m


def _mystery(sc, hoods):
    """Rain-night look of the reference: hood up, cold light from behind, face left in shadow."""
    for o in hoods:
        o.hide_render = False
    sc.world.node_tree.nodes["Background"].inputs[0].default_value = (.012, .022, .032, 1)
    for name, energy, color in (("key", 0, (1, 1, 1)), ("fill", .6, (.55, .7, 1)), ("rim", 260, (.6, .78, 1))):
        L = bpy.data.objects[name].data; L.energy, L.color = energy, color


def render(cid, folder, mode, preset, checker=False, silhouette=False):
    blend = os.path.join(folder, f"{cid}.blend")
    if not os.path.exists(blend):
        raise Fail(f"{cid}: not built. Run: build --char {cid}")
    bpy.ops.wm.open_mainfile(filepath=blend)
    meshes = [o for o in bpy.data.objects if o.type == "MESH"]
    rig = next(o for o in bpy.data.objects if o.type == "ARMATURE")
    rig.hide_render = True
    sc, cam = stage(preset)
    if checker:
        M.swap_checker(meshes)
    hoods = [o for o in meshes if o.get("kb_hood")]
    if silhouette and hoods:
        _mystery(sc, hoods)
    elif silhouette:
        _silhouette(meshes)
    H, hunch = rig["kb_height_m"], rig.get("kb_hunch_deg", 0)
    out = os.path.join(folder, "renders"); os.makedirs(out, exist_ok=True)
    p = lambda n: os.path.join(out, f"{'sil_' if silhouette else ''}{n}.png")
    t0 = time.time()
    if mode == "turnaround":
        posing.relaxed(rig, hunch)
        for name, az in (("front", 0), ("left", 90), ("back", 180), ("three_quarter", 35)):
            # lights stay put, so turn the character instead of the camera
            rig.rotation_euler = (0, 0, -math.radians(az))
            shoot(sc, cam, p(f"turn_{name}"), (0, 0, H * .52), 4.6, 0, 85, 720, 1280)
    elif mode == "closeup_face":
        posing.relaxed(rig, hunch)
        if posing.approved(rig):
            neck = _bone(rig, "DEF-spine.006"); target = (0, neck.y - .06, neck.z + .065)
        else:
            head = _bone(rig, "DEF-eye.L"); target = (0, head.y, head.z - .045)
        for name, vals in (("neutral", {}), ("A", {"A": 1}), ("O", {"O": 1}), ("Smile", {"Smile": 1}), ("Frown", {"Frown": 1}),
                           ("Blink", {"Blink_L": 1, "Blink_R": 1})):
            posing.shape(meshes, **vals)
            shoot(sc, cam, p(f"face_{name}"), target, .95, 12, 110, 720, 720)
    elif mode == "closeup_hand":
        for name, fn in (("open", lambda: posing.curl(rig, "L", 0)), ("fist", lambda: posing.curl(rig, "L", 1)),
                         ("point", lambda: posing.point(rig, "L"))):
            posing.relaxed(rig, hunch)
            fn()
            h = _bone(rig, "DEF-f_middle.01.L")
            shoot(sc, cam, p(f"hand_{name}"), (h.x, h.y, h.z), .75, 30, 100, 720, 720)
    else:
        raise Fail(f"unknown mode {mode}")
    print(f"rendered {cid} {mode} in {time.time() - t0:.1f}s -> {out}")
    return out


def lineup(ids, out_root, preset, silhouette=False):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    rigs = []
    for i, cid in enumerate(ids):
        blend = os.path.join(out_root, cid, f"{cid}.blend")
        if not os.path.exists(blend):
            raise Fail(f"{cid}: not built. Run: build --char {cid}")
        with bpy.data.libraries.load(blend) as (src, dst):
            dst.collections = [cid]
        col = dst.collections[0]
        bpy.context.scene.collection.children.link(col)
        rig = next(o for o in col.objects if o.type == "ARMATURE")
        posing.relaxed(rig, rig.get("kb_hunch_deg", 0))
        rig.location = ((i - (len(ids) - 1) / 2) * .68, 0, 0)
        rig.hide_render = True
        rigs.append(rig)
    sc, cam = stage(preset)
    if silhouette:
        _silhouette([o for o in bpy.data.objects if o.type == "MESH"])
    for L in (o for o in bpy.data.objects if o.type == "LIGHT"):
        L.data.energy *= 2.2; L.data.size *= 2.5
    os.makedirs(out_root, exist_ok=True)
    path = os.path.join(out_root, "lineup.png")
    shoot(sc, cam, path, (0, 0, .92), 9.0, 0, 62 if len(ids) > 3 else 120, 1920, 900)
    return path
