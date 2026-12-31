#!/usr/bin/env python3
"""Render a character .blend: turnaround at rest and one posed frame (rig check).
Usage: preview.py <char.blend> <out_prefix>"""
import math, sys
import bpy
from mathutils import Matrix, Vector

bpy.ops.wm.open_mainfile(filepath=sys.argv[1])
sc = bpy.context.scene
cam = bpy.data.objects.new("c", bpy.data.cameras.new("c")); sc.collection.objects.link(cam); sc.camera = cam
cam.data.type = "ORTHO"
for e, a in ((2.2, (55, 0, 25)), (1.0, (65, 0, -65)), (1.2, (60, 0, 160))):
    s = bpy.data.objects.new("s", bpy.data.lights.new("s", "SUN")); sc.collection.objects.link(s); s.data.energy = e; s.rotation_euler = [math.radians(v) for v in a]
sc.world = bpy.data.worlds.new("w"); sc.world.node_tree.nodes["Background"].inputs[0].default_value = (.22, .22, .23, 1)
sc.render.engine = "CYCLES"; sc.cycles.samples = 12; sc.cycles.use_denoising = True
sc.view_settings.view_transform = "Standard"
rig = bpy.data.objects["rig"]


def shot(name, yaw, centre, height, size):
    r = math.radians(yaw); c = Vector(centre)
    cam.location = c + Vector((math.sin(r) * 4, -math.cos(r) * 4, 0))
    cam.rotation_euler = (c - cam.location).to_track_quat("-Z", "Y").to_euler()
    cam.data.ortho_scale = height
    sc.render.resolution_x, sc.render.resolution_y = size
    sc.render.filepath = f"{sys.argv[2]}_{name}.png"; bpy.ops.render.render(write_still=True)


def turn(bone, axis, degrees):
    """Rotate a bone about a world axis through its head."""
    bpy.context.view_layer.update()
    pb = rig.pose.bones[bone]
    head = pb.head.copy()
    pb.matrix = Matrix.Translation(head) @ Matrix.Rotation(math.radians(degrees), 4, axis) @ Matrix.Translation(-head) @ pb.matrix


for i, yaw in enumerate((0, 40, 90, 180)):
    shot(f"r{i}", yaw, (0, 0, .87), 1.85, (500, 900))
shot("face", 0, (0, 0, rig.data.bones["head"].head_local.z + .03), .42, (600, 600))
shot("face34", 35, (0, 0, rig.data.bones["head"].head_local.z + .03), .42, (600, 600))
keys = bpy.data.objects["body"].data.shape_keys.key_blocks
for name, vals in (("talk", {"open": .8}), ("blink", {"blink.L": 1, "blink.R": 1}), ("brow", {"brow_up": 1, "open": .35})):
    for k in keys:
        k.value = vals.get(k.name, 0)
    shot(name, 0, (0, 0, rig.data.bones["head"].head_local.z + .06), .3, (600, 600))
for k in keys:
    k.value = 0
turn("forearm.L", "X", -75); turn("upperarm.L", "X", -20); turn("upperarm.R", "Y", 25); turn("head", "Z", 25)
turn("thigh.R", "X", -35); turn("shin.R", "X", 45)
shot("pose0", 25, (0, 0, .87), 1.95, (700, 900))
shot("pose1", -60, (0, 0, .87), 1.95, (700, 900))
