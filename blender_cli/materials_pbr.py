"""Principled BSDF materials (Blender 4.2+ socket names). Every name is prefixed with the character id.
Base colours are constants or packed images only, so the GLB keeps them; procedural nodes drive bump/roughness."""
import bpy
import numpy as np
from common import Fail, lin

CHECKER = "MAT_UV_Checker"


def _new(name):
    if name in bpy.data.materials:
        raise Fail(f"material name conflict: {name}")
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    return m, m.node_tree, m.node_tree.nodes["Principled BSDF"]


def _noise_bump(nt, bsdf, scale, strength, rough_lo, rough_hi):
    co = nt.nodes.new("ShaderNodeTexCoord")
    noise = nt.nodes.new("ShaderNodeTexNoise"); noise.inputs["Scale"].default_value = scale
    nt.links.new(co.outputs["Object"], noise.inputs["Vector"])
    bump = nt.nodes.new("ShaderNodeBump")
    bump.inputs["Strength"].default_value, bump.inputs["Distance"].default_value = strength, .002
    nt.links.new(noise.outputs["Fac"], bump.inputs["Height"])
    nt.links.new(bump.outputs["Normal"], bsdf.inputs["Normal"])
    rng = nt.nodes.new("ShaderNodeMapRange")
    rng.inputs["From Min"].default_value, rng.inputs["From Max"].default_value = .3, .7
    rng.inputs["To Min"].default_value, rng.inputs["To Max"].default_value = rough_lo, rough_hi
    nt.links.new(noise.outputs["Fac"], rng.inputs["Value"])
    nt.links.new(rng.outputs["Result"], bsdf.inputs["Roughness"])


def _image(nt, bsdf, image, alpha=False):
    t = nt.nodes.new("ShaderNodeTexImage"); t.image = image
    nt.links.new(t.outputs["Color"], bsdf.inputs["Base Color"])
    if alpha:
        nt.links.new(t.outputs["Alpha"], bsdf.inputs["Alpha"])


def image_from_array(name, a):
    """a: (h, w, 4) float, row 0 = bottom. Returns a packed image."""
    h, w = a.shape[:2]
    im = bpy.data.images.new(name, w, h, alpha=True)
    im.pixels.foreach_set(a.astype(np.float32).ravel())
    im.pack()
    return im


def pixels(path):
    im = bpy.data.images.load(path)
    w, h = im.size
    a = np.empty(w * h * 4, np.float32); im.pixels.foreach_get(a)
    bpy.data.images.remove(im)
    return a.reshape(h, w, 4)


def skin(cid, image):
    m, nt, b = _new(f"{cid}__skin")
    _image(nt, b, image)
    b.inputs["Subsurface Weight"].default_value = .25
    b.inputs["Subsurface Radius"].default_value = (1.0, .45, .25)
    b.inputs["Subsurface Scale"].default_value = .006
    _noise_bump(nt, b, 420, .25, .44, .52)
    return m


def fabric(cid, name, color, rough=(.85, .92)):
    m, nt, b = _new(f"{cid}__{name}")
    b.inputs["Base Color"].default_value = lin(color)
    _noise_bump(nt, b, 260, .5, *rough)
    return m


def leather(cid, name, color):
    m, nt, b = _new(f"{cid}__{name}")
    b.inputs["Base Color"].default_value = lin(color)
    b.inputs["Coat Weight"].default_value, b.inputs["Coat Roughness"].default_value = .15, .25
    _noise_bump(nt, b, 110, .45, .35, .45)
    return m


def solid(cid, name, color, rough=.4, metal=0.0, coat=0.0, alpha=1.0):
    key = f"{cid}__{name}"
    if key in bpy.data.materials:
        return bpy.data.materials[key]
    m, nt, b = _new(key)
    b.inputs["Base Color"].default_value = lin(color)
    b.inputs["Roughness"].default_value, b.inputs["Metallic"].default_value = rough, metal
    b.inputs["Coat Weight"].default_value = coat
    b.inputs["Alpha"].default_value = alpha
    if alpha < 1:
        m.blend_method = "BLEND"
    return m


def textured(cid, name, image, rough, coat=0.0, alpha=False):
    m, nt, b = _new(f"{cid}__{name}")
    _image(nt, b, image, alpha)
    b.inputs["Roughness"].default_value, b.inputs["Coat Weight"].default_value = rough, coat
    b.inputs["Coat Roughness"].default_value = .02
    if alpha:
        m.blend_method = "HASHED"
    return m


def uv_checker():
    m = bpy.data.materials.get(CHECKER)
    if m:
        return m
    y, x = np.mgrid[0:1024, 0:1024]
    a = np.ones((1024, 1024, 4))
    on = ((x // 64) + (y // 64)) % 2 == 0
    a[:, :, 0] = np.where(on, .9, .12); a[:, :, 1] = np.where(on, x / 1023, .12); a[:, :, 2] = np.where(on, y / 1023, .14)
    m, nt, b = _new(CHECKER)
    _image(nt, b, image_from_array(CHECKER, a))
    b.inputs["Roughness"].default_value = .8
    return m


def swap_checker(objects):
    """Put the checker on every material slot; returns a function that restores the originals."""
    saved = []
    for o in objects:
        if o.type == "MESH":
            for s in o.material_slots:
                saved.append((s, s.material)); s.material = uv_checker()

    def restore():
        for s, m in saved:
            s.material = m
    return restore


def uv_stretch(o):
    """Spread of log(UV area / 3D area) over the faces; 0 = perfectly even texel density."""
    me = o.data
    me.calc_loop_triangles()
    uv = me.uv_layers.active.data
    vals = []
    for t in me.loop_triangles:
        p = [me.vertices[i].co for i in t.vertices]
        q = [uv[i].uv for i in t.loops]
        a3 = (p[1] - p[0]).cross(p[2] - p[0]).length
        e1, e2 = q[1] - q[0], q[2] - q[0]
        a2 = abs(e1.x * e2.y - e1.y * e2.x)
        if a3 > 1e-10 and a2 > 1e-12:
            vals.append(a2 / a3)
    return round(float(np.std(np.log(vals))), 3) if vals else None
