import math, sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy
bpy.ops.wm.read_factory_settings(use_empty=True)
import chars
a, ra = chars.make("bram"); b, rb = chars.make("dimas")
ra.location.x, rb.location.x = -.45, .45
sc = bpy.context.scene
sc.render.engine = "CYCLES"; sc.cycles.samples = 24; sc.cycles.use_denoising = True
sc.render.resolution_x, sc.render.resolution_y = 900, 900
cam = bpy.data.objects.new("c", bpy.data.cameras.new("c")); sc.collection.objects.link(cam); sc.camera = cam
cam.data.lens = 60; cam.location = (0, -4.2, 1.15); cam.rotation_euler = (math.radians(90), 0, 0)
sun = bpy.data.objects.new("s", bpy.data.lights.new("s", "SUN")); sc.collection.objects.link(sun)
sun.data.energy = 3; sun.rotation_euler = (math.radians(50), 0, math.radians(30))
sc.world = bpy.data.worlds.new("w"); sc.world.node_tree.nodes["Background"].inputs[0].default_value = (.25, .25, .27, 1)
sc.render.filepath = sys.argv[-1]
bpy.ops.render.render(write_still=True)
