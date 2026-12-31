"""10 s test scene for Kantong Bukti Eps 1: evidence room, Bram + Dimas, walk, hand-over, lip-synced dialogue.
Run: scene.py <out_dir> [frame,frame,...]   (no list = every frame, skipping ones already rendered)"""
import json, math, os, sys
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
import bpy
from mathutils import Matrix, Vector, noise

bpy.ops.wm.read_factory_settings(use_empty=True)
import chars

FPS, N = 24, 240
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

# evidence table (standing height) in front of Bram
TOP = .98
box("tabletop", (.74, .46, .035), (-.34, -.14, TOP - .0175), steel)
for px in (-.68, 0.0):
    for py in (-.34, .06):
        box("leg", (.035, .035, TOP - .035), (px, py, (TOP - .035) / 2), steel, 0)
box("logbook", (.2, .26, .03), (-.6, -.2, TOP + .015), mat("book", (.02, .022, .024), .7))
box("tape", (.09, .09, .04), (-.52, .02, TOP + .02), red, .02)

# phone on the table; screen lights when N writes
phone_tex = os.path.join(HERE, "../evidence-noir-ep01/build/cycles/prop_newmsg.png")
box("phonebody", (.082, .166, .011), (-.085, -.23, TOP + .0055), mat("ph", (.008, .008, .01), .2, .3), .005)
pm = mat("screen", (.02, .02, .025), .12, image=phone_tex, emit=1.0)
screen = obj("screen", [(-.039, -.08, 0), (.039, -.08, 0), (.039, .08, 0), (-.039, .08, 0)], [(0, 1, 2, 3)], pm, [(.08, .06), (.92, .06), (.92, .94), (.08, .94)])
screen.location = (-.085, -.23, TOP + .0114)
glow = pm.node_tree.nodes["Principled BSDF"].inputs["Emission Strength"]
phlight = bpy.data.objects.new("phl", bpy.data.lights.new("phl", "AREA"))
col.objects.link(phlight)
phlight.location, phlight.data.size, phlight.data.color = (-.085, -.23, TOP + .05), .08, (.55, .65, 1)
phlight.rotation_euler = (math.pi, 0, 0)

# evidence bag with the receipt; origin = the sealed top edge, so it hangs from the fingers
bagroot = empty("bag")
receipt_tex = os.path.join(HERE, "../evidence-noir-ep01/build/cycles/prop_receipt.png")
quad("bagback", .19, .27, mat("film", (.6, .68, .72), .08, alpha=.16), bagroot, y=.004, cz=-.135)
quad("receipt", .118, .205, mat("rc", (1, 1, 1), .8, image=receipt_tex, emit=.12), bagroot, y=0, cz=-.145)
quad("bagfront", .19, .27, mat("film2", (.7, .75, .8), .03, alpha=.07), bagroot, y=-.004, cz=-.135)
box("seal", (.19, .012, .03), (0, 0, -.015), red, .002, bagroot)
for sx in (-.095, .095):
    box("edge", (.003, .01, .27), (sx, 0, -.135), label, 0, bagroot)
box("edgeb", (.19, .01, .003), (0, 0, -.27), label, 0, bagroot)

# hanging lamp + light rig
shade = mat("shade", (.03, .035, .035), .35, .8)
for i in range(1):
    bpy.ops.mesh.primitive_cone_add(vertices=40, radius1=.2, radius2=.05, depth=.14, location=(-.2, .1, 2.12), end_fill_type="NOTHING")
    bpy.context.object.data.materials.append(shade)
box("cord", (.008, .008, 1.0), (-.2, .1, 2.68), rack, 0)
box("bulb", (.07, .07, .04), (-.2, .1, 2.08), mat("bulb", (1, .75, .45), .5, emit=14), .02)


def light(kind, loc, energy, color, size=.3, target=(0, .1, 1.2)):
    o = bpy.data.objects.new("l", bpy.data.lights.new("l", kind))
    col.objects.link(o)
    o.location, o.data.energy, o.data.color = loc, energy, color
    if kind == "AREA":
        o.data.size = size
    o.rotation_euler = (Vector(target) - Vector(loc)).to_track_quat("-Z", "Y").to_euler()
    return o


light("AREA", (-.2, .0, 2.02), 30, (1.0, .72, .46), .28, (-.1, 0, 1.0))   # lamp pool
light("AREA", (1.4, -1.9, 1.9), 34, (1.0, .86, .72), 1.0)                  # soft key for faces
light("AREA", (-2.0, -.9, 1.6), 14, (.45, .6, 1.0), 1.2)                   # cool fill
light("AREA", (1.6, 1.25, 2.3), 26, (.4, .58, 1.0), .6, (.2, .2, 1.4))     # rim
sc.world = bpy.data.worlds.new("w")
bg = sc.world.node_tree.nodes["Background"]
bg.inputs[0].default_value, bg.inputs[1].default_value = (.02, .025, .035, 1), 1.0

# ---------------- characters
bram, rb = chars.make("bram")
dimas, rd = chars.make("dimas")
dlg = json.load(open(os.path.join(HERE, "build/env.json")))


class Actor:
    def __init__(self, body, rig, pos, yaw):
        self.body, self.rig, self.yaw = body, rig, yaw
        rig.location, rig.rotation_euler = pos, (0, 0, yaw)
        bpy.context.view_layer.update()
        self.home = Vector(pos)
        self.rest = {b.name: rig.matrix_world @ b.head_local for b in rig.data.bones}
        self.local = {k: rig.matrix_world.inverted() @ v for k, v in self.rest.items()}
        self.ik = {}
        for side in "LR":
            for limb, end, chain in (("foot", f"lowerleg02.{side}", 4), ("hand", f"lowerarm02.{side}", 4)):
                tgt, pole = empty(f"{rig.name}_{limb}{side}"), empty(f"{rig.name}_{limb}pole{side}")
                pb = rig.pose.bones[end]
                c = pb.constraints.new("IK")
                c.target, c.chain_count, c.use_stretch = tgt, chain, False
                # twist segments only follow: no knee/elbow bend inside a thigh, shin or forearm
                for twist in ((f"upperleg02.{side}", end) if limb == "foot" else (f"upperarm02.{side}", end)):
                    t = rig.pose.bones[twist]
                    t.lock_ik_x = t.lock_ik_y = t.lock_ik_z = True
                self.ik[limb + side] = (tgt, pole)
            foot = rig.pose.bones[f"foot.{side}"]
            cr = foot.constraints.new("COPY_ROTATION")
            aim = empty(f"{rig.name}_footrot{side}")
            aim.rotation_mode = "QUATERNION"
            cr.target = aim
            self.ik["rot" + side] = (aim, (rig.matrix_world @ rig.data.bones[f"foot.{side}"].matrix_local).to_quaternion())
            # pre-bend knees and elbows so IK folds them the anatomical way
            for name, ang in ((f"lowerleg01.{side}", .12), (f"lowerarm01.{side}", -.35)):
                b = rig.pose.bones[name]
                b.rotation_mode = "XYZ"
                axis = b.bone.matrix_local.to_3x3().inverted() @ Vector((1, 0, 0))
                b.rotation_quaternion = (1, 0, 0, 0)
                b.rotation_mode = "QUATERNION"
                b.rotation_quaternion = Matrix.Rotation(ang, 3, axis.normalized()).to_quaternion()
        self.look = empty(rig.name + "_look")
        for bone, influence in (("head", .75), ("eye.L", 1.0), ("eye.R", 1.0)):
            pb = rig.pose.bones[bone]
            fwd = pb.bone.matrix_local.to_3x3().inverted() @ Vector((0, -1, 0))
            axis = max(range(3), key=lambda i: abs(fwd[i]))
            c = pb.constraints.new("DAMPED_TRACK")
            c.target, c.influence = self.look, influence
            c.track_axis = ("TRACK_" if fwd[axis] > 0 else "TRACK_NEGATIVE_") + "XYZ"[axis]

    def fwd(self):
        return Vector((math.sin(self.yaw), -math.cos(self.yaw), 0))

    def side(self, s):  # character's own left (+X when facing -Y) rotated into the world
        return Matrix.Rotation(self.yaw, 3, "Z") @ Vector((1 if s == "L" else -1, 0, 0))

    def world(self, name, offset=Vector((0, 0, 0))):
        """Rest position of a bone, moved with the rig's current location."""
        return self.rest[name] + (self.rig.location - self.home) + offset

    def hang(self, s):  # relaxed wrist position beside the thigh
        sh = self.world(f"upperarm01.{s}")
        reach = (self.rest[f"upperarm01.{s}"] - self.rest[f"wrist.{s}"]).length
        return sh + self.side(s) * .07 + self.fwd() * .03 + Vector((0, 0, -reach * .96))

    def curl(self, s, amount, f):
        for k in range(1, 6):
            for j in (1, 2, 3):
                pb = self.rig.pose.bones[f"finger{k}-{j}.{s}"]
                pb.rotation_mode = "XYZ"
                pb.rotation_euler = (amount * (.35 if k == 1 else 1.0), 0, 0)
                pb.keyframe_insert("rotation_euler", frame=f)

    def face(self, f, values):
        keys = self.body.data.shape_keys.key_blocks
        for name, v in values.items():
            keys[name].value = v
            keys[name].keyframe_insert("value", frame=f)


B = Actor(bram, rb, (-.56, .24, 0), math.radians(46))
D = Actor(dimas, rd, (1.75, .3, 0), math.radians(-62))

VIS = dict(a="aa", e="E", i="I", o="O", u="U", m="PP", b="PP", p="PP", f="FF", v="FF", t="DD", d="DD", l="nn", n="nn",
           r="RR", s="SS", z="SS", c="CH", j="CH", k="kk", g="kk", q="kk", x="SS", y="I", w="U", h="E")
VNAMES = sorted({"viseme_" + v for v in VIS.values()} | {"viseme_sil"})


def mouth(who, t):
    w = {n: 0.0 for n in VNAMES}
    jaw = 0.0
    for line in dlg:
        if line["who"] == who and line["start"] <= t < line["start"] + line["dur"]:
            text = [c for c in line["text"].lower() if c in VIS]
            u = (t - line["start"]) / line["dur"] * len(text)
            i = min(len(text) - 1, int(u))
            loud = line["env"][min(len(line["env"]) - 1, int((t - line["start"]) * 24))]
            amp = min(1.0, loud * 1.8)
            frac = u - i
            w["viseme_" + VIS[text[i]]] = amp * .9
            nxt = "viseme_" + VIS[text[min(len(text) - 1, i + 1)]]
            w[nxt] = max(w[nxt], amp * .9 * max(0, frac - .5))
            jaw = amp * (.28 if text[i] in "aoe" else .1)
    w["jawOpen"] = jaw
    return w


# Dimas walks: 5 steps, the planted foot never moves (targets are fixed in the world until it lifts)
WALK0, WALK1, END = .15, 3.05, Vector((.36, .24, 0))
START = D.home.copy()
STEPS = 5


def walk_pos(t):
    u = min(1, max(0, (t - WALK0) / (WALK1 - WALK0)))
    u = u - math.sin(2 * math.pi * u) / (2 * math.pi) * .35   # ease in and out
    return START.lerp(END, u), u


def foot_at(side, u):
    """World ankle position of one foot at walk progress u (0..1)."""
    k = u * STEPS
    lateral = D.side(side) * (abs(D.rest[f"foot.{side}"].x - D.home.x) * 0 + .095)
    z = D.rest[f"foot.{side}"].z
    stride = (END - START) / STEPS
    phase = 0 if side == "L" else 1

    def plant(i):  # where this foot lands on its i-th swing
        return START + stride * min(STEPS, max(0, i + 1))

    pos, lift = START.copy(), 0.0
    for i in range(phase, STEPS + 2, 2):
        a, b = i, i + 1
        if k >= b:
            pos = plant(i)
        elif k > a:
            q = smooth(a, b, k)
            pos = pos.lerp(plant(i), q)
            lift = math.sin(math.pi * q) * .085 if (plant(i) - pos).length > .01 or q < 1 else 0
            break
    p = pos + lateral
    p.z = z + lift
    return p


# bag choreography: lies on the table, lifted by Bram, handed to Dimas
REST_BAG = Vector((-.24, -.10, TOP + .008))
SHOW = Vector((-.16, .0, 1.31))
PASS = Vector((.0, .06, 1.30))
DHOLD = Vector((.10, .05, 1.31))


def grip_point(t):
    p = REST_BAG
    p = lerp(p, SHOW, smooth(.55, 1.45, t))
    p = lerp(p, PASS, smooth(3.55, 4.35, t))
    p = lerp(p, DHOLD, smooth(4.6, 5.3, t))
    return p


HAND_OFF = 4.45
cam = bpy.data.objects.new("c", bpy.data.cameras.new("c"))
col.objects.link(cam)
sc.camera = cam
SHOTS = [  # (end time, position from, position to, look from, look to, lens)
    (3.5, (.62, -3.25, 1.55), (.42, -2.95, 1.52), (.15, .1, 1.13), (-.02, .1, 1.2), 46),
    (7.8, (.28, -2.0, 1.53), (.16, -1.82, 1.52), (-.07, .1, 1.34), (-.06, .1, 1.37), 52),
    (8.6, (.05, -.78, 1.55), (.03, -.70, 1.5), (-.09, -.22, TOP), (-.09, -.22, TOP), 60),
    (10.1, (.34, -1.12, 1.62), (.26, -1.0, 1.62), (-.45, .16, 1.55), (-.45, .16, 1.55), 70),
]

for f in range(1, N + 1):
    t = (f - 1) / FPS
    # --- Dimas locomotion
    pos, u = walk_pos(t)
    walking = smooth(WALK0, WALK0 + .3, t) * (1 - smooth(WALK1 - .3, WALK1, t))
    bob = -.022 * walking * abs(math.cos(math.pi * u * STEPS))
    D.rig.location = pos + Vector((0, 0, bob - .012))
    B.rig.location = B.home + Vector((0, 0, -.008 + .0025 * math.sin(t * 1.9)))
    D.rig.keyframe_insert("location", frame=f)
    B.rig.keyframe_insert("location", frame=f)
    for actor in (B, D):
        for side in "LR":
            tgt, pole = actor.ik["foot" + side]
            if actor is D:
                tgt.location = foot_at(side, u)
            else:
                tgt.location = actor.rest[f"foot.{side}"]
            tgt.keyframe_insert("location", frame=f)
            aim, rq = actor.ik["rot" + side]
            aim.rotation_quaternion = rq
            aim.keyframe_insert("rotation_quaternion", frame=f)
    # --- hands
    g = grip_point(t)
    bram_r = smooth(.0, .55, t) * (1 - smooth(4.55, 5.4, t))
    grab = smooth(3.7, 4.4, t)
    for side in "LR":
        swing = math.sin(math.pi * u * STEPS + (0 if side == "L" else math.pi)) * .11 * walking
        hb, _ = B.ik["hand" + side]
        hd, _ = D.ik["hand" + side]
        pb, pd = B.hang(side), D.hang(side) + D.fwd() * swing
        if side == "L":   # Bram's near hand works the bag
            pb = pb.lerp(g + Vector((-.075, .03, -.005)), bram_r)
        else:             # Dimas reaches with his right hand (near the camera side)
            pd = pd.lerp(g + Vector((.075, .02, -.02)), grab)
        hb.location, hd.location = pb, pd
        hb.keyframe_insert("location", frame=f)
        hd.keyframe_insert("location", frame=f)
    B.curl("L", .15 + .55 * bram_r, f)
    B.curl("R", .2, f)
    D.curl("R", .15 + .55 * grab, f)
    D.curl("L", .2, f)
    # --- eyes and head
    mouth_b = B.rest["head"] + Vector((0, 0, .03))
    mouth_d = D.rest["head"] + (D.rig.location - D.home) + Vector((0, 0, .03))
    bl = lerp(g + Vector((0, 0, -.1)), mouth_d, smooth(2.0, 2.7, t))
    bl = lerp(bl, mouth_d, smooth(4.7, 5.0, t))
    bl = lerp(bl, Vector((-.085, -.23, TOP)), smooth(7.85, 8.15, t))
    bl = lerp(bl, mouth_d, smooth(8.75, 9.05, t))
    dl = lerp(D.home.lerp(mouth_b, 1), g + Vector((0, 0, -.12)), smooth(3.4, 3.9, t))
    dl = lerp(dl, mouth_b, smooth(6.2, 6.6, t))
    dl = lerp(dl, Vector((-.085, -.23, TOP)), smooth(7.9, 8.2, t))
    B.look.location, D.look.location = bl, dl
    B.look.keyframe_insert("location", frame=f)
    D.look.keyframe_insert("location", frame=f)
    # --- face
    for actor, who, blinks in ((B, "bram", (1.9, 5.9, 9.65)), (D, "dimas", (.9, 3.3, 6.9, 9.2))):
        v = mouth(who, t)
        blink = max((max(0, 1 - abs(t - b) / .09) for b in blinks), default=0)
        v["eyeBlinkLeft"] = v["eyeBlinkRight"] = blink
        frown = .35 if who == "bram" else .0
        v["browDownLeft"] = v["browDownRight"] = frown + (.3 * smooth(8.3, 8.8, t) if who == "bram" else 0)
        v["browInnerUp"] = .45 * smooth(5.2, 5.8, t) * (1 - smooth(7.4, 7.9, t)) if who == "dimas" else .3 * smooth(8.2, 8.7, t)
        actor.face(f, v)
    # --- phone
    on = smooth(7.85, 8.0, t)
    glow.default_value = .03 + 1.5 * on
    glow.keyframe_insert("default_value", frame=f)
    phlight.data.energy = 1.6 * on
    phlight.data.keyframe_insert("energy", frame=f)
    screen.location.x = -.085 + (.0025 * math.sin(f * 2.6) if 7.9 < t < 8.35 else 0)
    screen.keyframe_insert("location", frame=f)
    # --- camera
    start = 0.0
    for end, p0, p1, l0, l1, lens in SHOTS:
        if t < end:
            q = smooth(start, end, t)
            cam.location = Vector(p0).lerp(Vector(p1), q)
            cam.rotation_euler = (Vector(l0).lerp(Vector(l1), q) - cam.location).to_track_quat("-Z", "Y").to_euler()
            cam.data.lens = lens
            break
        start = end
    cam.keyframe_insert("location", frame=f)
    cam.keyframe_insert("rotation_euler", frame=f)
    cam.data.keyframe_insert("lens", frame=f)

# the bag follows the solved hand, so there is never a gap between fingers and plastic
dg = bpy.context.evaluated_depsgraph_get()


def finger_grip(actor, side):
    r = actor.rig.evaluated_get(bpy.context.evaluated_depsgraph_get())
    a = r.matrix_world @ r.pose.bones[f"finger2-2.{side}"].head
    b = r.matrix_world @ r.pose.bones[f"finger1-2.{side}"].head
    return (a + b) / 2


bag_keys = []
for f in range(1, N + 1):
    t = (f - 1) / FPS
    sc.frame_set(f)
    held = smooth(.5, .62, t)
    pb, pd = finger_grip(B, "L"), finger_grip(D, "R")
    p = pb.lerp(pd, smooth(HAND_OFF, HAND_OFF + .3, t))
    p = REST_BAG.lerp(p, held)
    tilt = smooth(.6, 1.4, t)                      # flat on the table -> hanging from the seal
    p.z = max(p.z, TOP + .006 + .27 * tilt * (1 - smooth(1.4, 1.5, t)) * 0)
    bag_keys.append((f, p.copy(), ((1 - tilt) * math.radians(-90), 0, math.radians(12) * tilt - math.radians(16) * smooth(4.4, 5.3, t))))
for f, p, rot in bag_keys:
    bagroot.location, bagroot.rotation_euler = p, rot
    bagroot.keyframe_insert("location", frame=f)
    bagroot.keyframe_insert("rotation_euler", frame=f)

sc.render.engine = "CYCLES"
sc.cycles.samples = 24
sc.cycles.use_denoising = True
sc.cycles.max_bounces = 5
sc.cycles.transparent_max_bounces = 24
sc.render.use_persistent_data = True
sc.render.resolution_x, sc.render.resolution_y = 720, 1280
sc.view_settings.view_transform = "AgX"
sc.view_settings.look = "AgX - Medium High Contrast"
sc.view_settings.exposure = .35

out = sys.argv[1]
frames = [int(x) for x in sys.argv[2].split(",")] if len(sys.argv) > 2 else range(1, N + 1)
os.makedirs(out, exist_ok=True)
for f in frames:
    path = os.path.join(out, f"f{f:04d}.png")
    if len(sys.argv) <= 2 and os.path.exists(path):
        continue
    sc.frame_set(f)
    sc.render.filepath = path
    bpy.ops.render.render(write_still=True)
    print("frame", f, flush=True)
