"""Police basement evidence room (built from primitives). import env -> objects are in the current scene."""
import math
import bpy
from mathutils import Vector, noise

sc = bpy.context.scene
col = sc.collection


def smooth(a, b, t):
    u = min(1, max(0, (t - a) / (b - a)))
    return u * u * (3 - 2 * u)


def lerp(a, b, u):
    return a.lerp(b, u)


def mat(name, color, rough=.6, metal=0.0, emit=None, image=None, alpha=1.0, grain=0.0):
    m = bpy.data.materials.new(name)
    nt = m.node_tree
    b = nt.nodes["Principled BSDF"]
    b.inputs["Base Color"].default_value = (*color, 1)
    b.inputs["Roughness"].default_value = rough
    b.inputs["Metallic"].default_value = metal
    b.inputs["Alpha"].default_value = alpha
    if grain:  # break up flat colour: concrete, cardboard, steel wear
        tex, mix = nt.nodes.new("ShaderNodeTexNoise"), nt.nodes.new("ShaderNodeMixRGB")
        tex.inputs["Scale"].default_value, tex.inputs["Detail"].default_value = grain, 8
        co = nt.nodes.new("ShaderNodeTexCoord")
        nt.links.new(co.outputs["Object"], tex.inputs["Vector"])
        mix.inputs[1].default_value = (*[c * .55 for c in color], 1)
        mix.inputs[2].default_value = (*[c * 1.35 for c in color], 1)
        nt.links.new(tex.outputs["Fac"], mix.inputs[0])
        nt.links.new(mix.outputs[0], b.inputs["Base Color"])
    if image:
        t = nt.nodes.new("ShaderNodeTexImage")
        t.image = bpy.data.images.load(image)
        nt.links.new(t.outputs["Color"], b.inputs["Base Color"])
        nt.links.new(t.outputs["Alpha"], b.inputs["Alpha"])
        if emit:
            nt.links.new(t.outputs["Color"], b.inputs["Emission Color"])
    if emit:
        b.inputs["Emission Strength"].default_value = emit
        if not image:
            b.inputs["Emission Color"].default_value = (*color, 1)
    return m


def obj(name, verts, faces, m, uvs=None):
    me = bpy.data.meshes.new(name)
    me.from_pydata(verts, [], faces)
    if uvs:
        layer = me.uv_layers.new()
        for p in me.polygons:
            for li in p.loop_indices:
                layer.data[li].uv = uvs[me.loops[li].vertex_index]
    me.materials.append(m)
    o = bpy.data.objects.new(name, me)
    col.objects.link(o)
    return o


def box(name, size, loc, m, bevel=.006, parent=None):
    x, y, z = [s / 2 for s in size]
    v = [(i, j, k) for i in (-x, x) for j in (-y, y) for k in (-z, z)]
    f = [(0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3)]
    o = obj(name, v, f, m)
    o.location = loc
    if bevel:
        mod = o.modifiers.new("b", "BEVEL")
        mod.width, mod.segments = bevel, 2
    o.parent = parent
    return o


def quad(name, w, h, m, parent=None, z=0.0, y=0.0, cz=0.0):
    """Upright card facing -Y, centred on (0, y, cz)."""
    o = obj(name, [(-w / 2, y, cz - h / 2), (w / 2, y, cz - h / 2), (w / 2, y, cz + h / 2), (-w / 2, y, cz + h / 2)], [(0, 1, 2, 3)], m, [(0, 0), (1, 0), (1, 1), (0, 1)])
    o.parent = parent
    return o


def empty(name, loc=(0, 0, 0)):
    o = bpy.data.objects.new(name, None)
    o.location = loc
    col.objects.link(o)
    return o


# ---------------- environment: police basement evidence room
concrete = mat("concrete", (.09, .095, .09), .9, grain=3)
floor = mat("floor", (.06, .06, .058), .55, grain=2)
steel = mat("steel", (.16, .17, .18), .32, .9, grain=14)
rack = mat("rack", (.05, .055, .06), .45, .7)
carton = mat("carton", (.17, .105, .055), .85, grain=9)
label = mat("label", (.55, .53, .47), .8)
red = mat("red", (.75, .05, .03), .35)
box("floor", (8, 8, .1), (0, 0, -.05), floor, 0)
box("wall", (8, .1, 3.2), (0, 2.0, 1.6), concrete, 0)
box("wallL", (.1, 8, 3.2), (-2.6, 0, 1.6), concrete, 0)
for sx in (-1.75, -.55, .65):
    for px in (sx - .52, sx + .52):
        for py in (1.5, 1.92):
            box("post", (.035, .035, 2.1), (px, py, 1.05), rack, 0)
    for k, z in enumerate((.35, .85, 1.35, 1.85)):
        box("shelf", (1.08, .46, .03), (sx, 1.71, z), rack, 0)
        x = sx - .47
        i = 0
        while x < sx + .3:
            r = noise.noise(Vector((sx * 3 + i, z * 5, .3)))
            w, h = .24 + .08 * r, .24 + .1 * noise.noise(Vector((i, z, sx)))
            box("carton", (w, .36, h), (x + w / 2, 1.7, z + .015 + h / 2), carton, .008)
            box("tag", (w * .5, .004, h * .26), (x + w / 2, 1.517, z + .015 + h * .5), label, 0)
            x += w + .035
            i += 1
box("door", (.95, .05, 2.15), (1.9, 1.94, 1.075), mat("door", (.07, .085, .09), .5, .4, grain=5))
box("handle", (.14, .05, .03), (1.56, 1.89, 1.05), steel)
box("window", (.7, .03, .3), (.9, 1.95, 2.45), mat("sky", (.12, .2, .32), .2, emit=1.2), 0)
for k in range(6):
    box("bar", (.018, .03, .3), (.6 + k * .12, 1.93, 2.45), rack, 0)

# work table at the back, clear of the actors
TOP = .9
box("tabletop", (.72, .5, .04), (-.85, .62, TOP - .02), steel)
for px in (-1.17, -.53):
    for py in (.41, .83):
        box("leg", (.04, .04, TOP - .04), (px, py, (TOP - .04) / 2), steel, 0)
box("logbook", (.2, .26, .035), (-1.0, .57, TOP + .0175), mat("book", (.02, .022, .024), .7))
box("tape", (.09, .09, .045), (-.67, .7, TOP + .022), red, .02)
box("evbox", (.3, .24, .18), (-.73, .6, TOP + .09), carton, .008)

# hanging lamp + light rig
shade = mat("shade", (.03, .035, .035), .35, .8)
for i in range(1):
    bpy.ops.mesh.primitive_cone_add(vertices=40, radius1=.2, radius2=.05, depth=.14, location=(-.2, .1, 2.22), end_fill_type="NOTHING")
    bpy.context.object.data.materials.append(shade)
box("cord", (.008, .008, 1.0), (-.2, .1, 2.78), rack, 0)
box("bulb", (.07, .07, .04), (-.2, .1, 2.18), mat("bulb", (1, .75, .45), .5, emit=14), .02)


for o in col.objects:                                  # the lamp body must not slice its own light into hard edges
    if o.type == "MESH" and o.location.z > 2.1 and abs(o.location.x + .2) < .01:
        o.visible_shadow = False


def light(kind, loc, energy, color, size=.3, target=(0, .1, 1.2)):
    o = bpy.data.objects.new("l", bpy.data.lights.new("l", kind))
    col.objects.link(o)
    o.location, o.data.energy, o.data.color = loc, energy, color
    if kind == "AREA":
        o.data.size = size
    o.rotation_euler = (Vector(target) - Vector(loc)).to_track_quat("-Z", "Y").to_euler()
    return o


light("AREA", (-.2, .55, 2.12), 30, (1.0, .72, .46), .4, (-.1, -.05, 1.0))  # lamp pool, behind the faces: hair light, no nose shadow
light("AREA", (1.4, -1.9, 1.9), 34, (1.0, .86, .72), 1.0)                  # soft key for faces
light("AREA", (-2.0, -.9, 1.6), 14, (.45, .6, 1.0), 1.2)                   # cool fill
light("AREA", (1.6, 1.25, 2.3), 26, (.4, .58, 1.0), .6, (.2, .2, 1.4))     # rim
sc.world = bpy.data.worlds.new("w")
bg = sc.world.node_tree.nodes["Background"]
bg.inputs[0].default_value, bg.inputs[1].default_value = (.02, .025, .035, 1), 1.0

