#!/usr/bin/env python3
"""Step 2: Blender Cycles (pip bpy, GPL, CPU) renders the wooden table and one evidence bag per prop.
1 Blender unit = 100 video px, camera orthographic top-down, so plates drop into the 2D timeline pixel-exact.
Usage: plates.py [name ...]   (run textures.js first)"""
import math, os, sys
import bpy
from mathutils import noise, Vector

HERE = os.path.dirname(os.path.abspath(__file__))
TEX = os.path.join(HERE, "../build/cycles")
OUT = os.path.abspath(os.path.join(HERE, "../../../series/kantong-bukti/assets/plates"))
TAG = {"receipt": "A", "back": "A", "watch": "B", "crown": "B", "idcard": "C", "phone": "D", "newmsg": "D", "doctor": "E"}
THICK = {"watch": .2, "crown": .2, "phone": .22, "newmsg": .22, "idcard": .07}


def reset(w, h, samples):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sc = bpy.context.scene
    sc.render.engine = "CYCLES"
    sc.cycles.samples = samples
    sc.cycles.use_denoising = True
    sc.cycles.transparent_max_bounces = 32
    sc.cycles.seed = 17
    sc.render.resolution_x, sc.render.resolution_y = w, h
    sc.view_settings.view_transform = "Standard"
    sc.world = bpy.data.worlds.new("w")
    cam = bpy.data.cameras.new("c")
    cam.type = "ORTHO"
    ob = bpy.data.objects.new("c", cam)
    ob.location = (0, 0, 20)
    sc.collection.objects.link(ob)
    sc.camera = ob
    return sc, cam


def world(color, strength):
    nt = bpy.context.scene.world.node_tree
    bg = nt.nodes["Background"]
    bg.inputs[0].default_value = (*color, 1)
    bg.inputs[1].default_value = strength


def sun(energy, color, rx, ry, angle=18):
    l = bpy.data.lights.new("s", "SUN")
    l.energy, l.color, l.angle = energy, color, math.radians(angle)
    o = bpy.data.objects.new("s", l)
    o.rotation_euler = (math.radians(rx), math.radians(ry), 0)
    bpy.context.scene.collection.objects.link(o)


def grid(name, w, h, z, nx=2, ny=2, wave=0.0, freq=1.0, cy=0.0, seed=0):
    verts, uvs, faces = [], [], []
    for j in range(ny):
        for i in range(nx):
            u, v = i / (nx - 1), j / (ny - 1)
            x, y = (u - .5) * w, (v - .5) * h + cy
            dz = wave * noise.noise(Vector((x * freq + seed, y * freq, seed * .7))) if wave else 0
            verts.append((x, y, z + dz))
            uvs.append((u, v))
    for j in range(ny - 1):
        for i in range(nx - 1):
            a = j * nx + i
            faces.append((a, a + 1, a + nx + 1, a + nx))
    me = bpy.data.meshes.new(name)
    me.from_pydata(verts, [], faces)
    layer = me.uv_layers.new()
    for poly in me.polygons:
        poly.use_smooth = True
        for li in poly.loop_indices:
            layer.data[li].uv = uvs[me.loops[li].vertex_index]
    ob = bpy.data.objects.new(name, me)
    bpy.context.scene.collection.objects.link(ob)
    return ob


def material(name):
    m = bpy.data.materials.new(name)
    nt = m.node_tree
    nt.nodes.clear()
    return m, nt, nt.nodes.new, nt.links.new


def textured(path, rough, shade=1.0, spec=.25):
    m, nt, new, link = material(os.path.basename(path))
    tex, bsdf, clear, mix, out = (new(t) for t in ("ShaderNodeTexImage", "ShaderNodeBsdfPrincipled", "ShaderNodeBsdfTransparent", "ShaderNodeMixShader", "ShaderNodeOutputMaterial"))
    tex.image = bpy.data.images.load(path)
    tex.extension = "CLIP"
    dim = new("ShaderNodeMixRGB")
    dim.blend_type = "MULTIPLY"
    dim.inputs[0].default_value = 1
    dim.inputs[2].default_value = (shade, shade, shade, 1)
    link(tex.outputs["Color"], dim.inputs[1])
    link(dim.outputs[0], bsdf.inputs["Base Color"])
    bsdf.inputs["Roughness"].default_value = rough
    bsdf.inputs["Specular IOR Level"].default_value = spec
    link(tex.outputs["Alpha"], mix.inputs[0])
    link(clear.outputs[0], mix.inputs[1])
    link(bsdf.outputs[0], mix.inputs[2])
    link(mix.outputs[0], out.inputs[0])
    return m, tex.image


def film(alpha, rough, color=(.82, .88, .93)):
    """Clear plastic that composites over any table: mostly transparent, a little haze, glossy highlights."""
    m, nt, new, link = material("film")
    clear, gloss, haze, a, b, out = (new(t) for t in ("ShaderNodeBsdfTransparent", "ShaderNodeBsdfGlossy", "ShaderNodeBsdfDiffuse", "ShaderNodeMixShader", "ShaderNodeMixShader", "ShaderNodeOutputMaterial"))
    gloss.inputs["Roughness"].default_value = rough
    haze.inputs["Color"].default_value = (*color, 1)
    a.inputs[0].default_value = .5
    link(haze.outputs[0], a.inputs[1])
    link(gloss.outputs[0], a.inputs[2])
    b.inputs[0].default_value = alpha
    link(clear.outputs[0], b.inputs[1])
    link(a.outputs[0], b.inputs[2])
    link(b.outputs[0], out.inputs[0])
    return m


def bag(name):
    sc, cam = reset(1000, 1250, 48)
    sc.render.film_transparent = True
    sc.render.image_settings.file_format = "PNG"
    sc.render.image_settings.color_mode = "RGBA"
    cam.ortho_scale = 10          # longest side: 8 x 10 units = 800 x 1000 video px
    world((.55, .55, .6), .42)
    sun(2.75, (1.0, .93, .82), -34, -30)
    catcher = grid("catch", 8, 10, 0)
    catcher.is_shadow_catcher = True
    grid("back", 6.96, 8.76, .03, 60, 76, .025, 1.1, seed=3).data.materials.append(film(.07, .25))
    # prop, centred in the bag below the seal
    m, image = textured(os.path.join(TEX, f"prop_{name}.png"), .28 if name in THICK else .75)
    w, h = image.size[0] / 200, image.size[1] / 200
    paper = name in ("receipt", "back", "doctor")
    thick = THICK.get(name, 0)
    layers = 8 if thick else 1
    for k in range(layers):
        top = k == layers - 1
        z = .07 + thick * k / max(1, layers - 1)
        g = grid(f"p{k}", w, h, z, 40 if paper else 2, 60 if paper else 2, .05 if paper else 0, .9, cy=-.45, seed=11)
        g.data.materials.append(m if top else textured(os.path.join(TEX, f"prop_{name}.png"), .5, .32)[0])
    # front film: creases catch the lamp; heat-sealed rim reads as a brighter edge
    grid("front", 7.0, 8.8, .36, 120, 150, .11, 1.05, seed=5).data.materials.append(film(.06, .09))
    edge = film(.32, .15)
    for x, y, ew, eh in ((-3.44, 0, .09, 8.8), (3.44, 0, .09, 8.8), (0, -4.36, 6.8, .09), (0, -4.2, 6.8, .03)):
        e = grid("edge", ew, eh, .38, cy=y)
        e.location.x = x
        e.data.materials.append(edge)
    seal, _ = textured(os.path.join(TEX, f"seal_{TAG[name]}.png"), .35)
    grid("seal", 7.0, .9, .4, 60, 6, .012, 2.0, cy=3.95, seed=7).data.materials.append(seal)
    sc.render.filepath = os.path.join(OUT, f"{name}.png")


def table():
    sc, cam = reset(1140, 1980, 48)
    sc.render.image_settings.file_format = "JPEG"
    sc.render.image_settings.quality = 90
    cam.ortho_scale = 19.8
    world((.015, .01, .008), 1.0)
    m, nt, new, link = material("wood")
    co, mp, grain, ramp, bsdf, bump, out = (new(t) for t in ("ShaderNodeTexCoord", "ShaderNodeMapping", "ShaderNodeTexNoise", "ShaderNodeValToRGB", "ShaderNodeBsdfPrincipled", "ShaderNodeBump", "ShaderNodeOutputMaterial"))
    mp.inputs["Scale"].default_value = (2.6, .12, 1)
    grain.inputs["Scale"].default_value = 1.6
    grain.inputs["Detail"].default_value = 12
    grain.inputs["Roughness"].default_value = .68
    grain.inputs["Distortion"].default_value = .6
    e = ramp.color_ramp.elements
    e[0].position, e[0].color = .38, (.018, .008, .004, 1)
    e[1].position, e[1].color = .66, (.17, .085, .038, 1)
    link(co.outputs["Object"], mp.inputs["Vector"])
    link(mp.outputs[0], grain.inputs["Vector"])
    link(grain.outputs["Fac"], ramp.inputs[0])
    link(ramp.outputs[0], bsdf.inputs["Base Color"])
    link(grain.outputs["Fac"], bump.inputs["Height"])
    bump.inputs["Strength"].default_value = .25
    bump.inputs["Distance"].default_value = .06
    link(bump.outputs[0], bsdf.inputs["Normal"])
    bsdf.inputs["Roughness"].default_value = .42
    link(bsdf.outputs[0], out.inputs[0])
    planks = 5
    for i in range(planks):  # separate boards, tiny gaps, so the grain does not repeat
        g = grid(f"plank{i}", 11.6 / planks - .012, 20, 0)
        g.location.x = -5.8 + (i + .5) * 11.6 / planks
        g.location.y = 0
        g.data.materials.append(m)
    lamp = bpy.data.lights.new("lamp", "AREA")
    lamp.energy, lamp.color, lamp.size = 720, (1.0, .72, .45), 3
    o = bpy.data.objects.new("lamp", lamp)
    o.location = (-1.5, .5, 5)
    sc.collection.objects.link(o)
    sc.render.filepath = os.path.join(OUT, "table.jpg")


os.makedirs(OUT, exist_ok=True)
for n in sys.argv[1:] or ["table", *TAG]:
    table() if n == "table" else bag(n)
    bpy.ops.render.render(write_still=True)
    print("plate", n, flush=True)
