"""Kantong Bukti episode 1 (90 s): Bram and Dimas in the evidence room.
Run: scene.py <dir with bram.blend/dimas.blend> <frames_dir> [frame,...]   (QUALITY=draft|standard|high, CHECK=1)"""
import json, math, os, sys
HERE = os.path.dirname(os.path.abspath(__file__))
ENV_DIR = os.path.join(HERE, "../kb-teaser3d"); TOOLS = os.path.join(HERE, "../../tools/scene3d")
sys.path[:0] = [ENV_DIR, TOOLS]
import bpy
from mathutils import Vector

bpy.ops.wm.read_factory_settings(use_empty=True)
import env
from env import box, mat, smooth
import actor
from actor import Actor
from render import render

FPS, N = 24, 2160
BLENDS, OUT = sys.argv[1], sys.argv[2]
sc = bpy.context.scene
dlg = json.load(open(os.path.join(HERE, "build/env.json")))
actor.DLG = dlg
V = lambda *a: Vector(a)


def track(t, keys):
    """Piecewise smooth interpolation: keys = [(time, value), ...]."""
    if t <= keys[0][0]:
        return keys[0][1]
    for (t0, a), (t1, b) in zip(keys, keys[1:]):
        if t < t1:
            u = smooth(t0, t1, t)
            return a.lerp(b, u) if isinstance(a, Vector) else a + (b - a) * u
    return keys[-1][1]


def window(t, a, b, ease=.45):          # 1 inside [a, b], eased at both ends
    return smooth(a, a + ease, t) * (1 - smooth(b - ease, b, t))


BYAW, DYAW = math.radians(48), math.radians(-50)
B = Actor("bram", BLENDS, V(-.33, .05, 0), BYAW)
D = Actor("dimas", BLENDS, V(1.35, .02, 0), DYAW)
D_START, D_END = D.rig.location.copy(), V(.36, .02, 0)
WALK0, WALK1, STEPS = .2, 2.5, 4


def walk_u(t):
    u = min(1, max(0, (t - WALK0) / (WALK1 - WALK0)))
    return u - math.sin(2 * math.pi * u) / (2 * math.pi) * .3


def feet_for(a, t):
    out = {}
    for s in "LR":
        rest = a.rest[f"foot.{s}"][0]
        if a is B:
            out[s] = B_FEET[s]
            continue
        side = a.rig.rotation_euler.to_matrix() @ V(rest.x, rest.y, 0)
        k = walk_u(t) * (STEPS + 1)          # one extra half-cycle so both feet end side by side
        stride = (D_END - D_START) / STEPS
        plant = lambda i: D_START + stride * min(STEPS, max(0, i + 1))
        pos, lift = D_START.copy(), 0.0
        for i in range(0 if s == "L" else 1, STEPS + 2, 2):
            if k >= i + 1:
                pos = plant(i)
            elif k > i:
                q = smooth(i, i + 1, k)
                lift = math.sin(math.pi * q) * .07 if (plant(i) - pos).length > .01 else 0
                pos = pos.lerp(plant(i), q)
                break
        p = pos + side
        p.z = rest.z + lift
        out[s] = p
    if a is D and t >= 3.0:
        return D_FEET
    return out


def rest_hand(a, s, swing=0.0):
    fwd = a.rig.rotation_euler.to_matrix() @ V(0, -1, 0)
    return a.point(f"hand.{s}") + fwd * swing + V(0, 0, .004)


# feet stay planted where they stand once the walk is over; only the bodies sway above them
B.rig.location = V(-.33, .05, 0); bpy.context.view_layer.update()
B_FEET = {s: B.M() @ B.rest[f"foot.{s}"][0] for s in "LR"}
D.rig.location, D.rig.rotation_euler.z = D_END.copy(), DYAW
D_FEET = {s: D.M() @ D.rest[f"foot.{s}"][0] for s in "LR"}
D.rig.location, D.rig.rotation_euler.z = D_START.copy(), math.radians(-74)

manila = mat("manila", (.42, .29, .11), .75, grain=18)
folder = bpy.data.objects.new("folder", None); sc.collection.objects.link(folder)
box("fold_back", (.235, .006, .31), (0, .004, 0), manila, .002, folder)
box("fold_front", (.235, .006, .31), (0, -.004, 0), manila, .002, folder)
box("fold_label", (.1, .002, .035), (0, -.0085, .09), mat("lbl", (.7, .68, .62), .8), 0, folder)
box("fold_tab", (.07, .006, .022), (.06, 0, .165), manila, .001, folder)
# the victim's phone: gripped upright in Dimas' left hand from the moment he brings it out
phone = bpy.data.objects.new("phone", None); sc.collection.objects.link(phone)
box("ph_body", (.072, .148, .009), (0, 0, 0), mat("ph", (.012, .012, .014), .3), .006, phone)
glow = mat("ph_screen", (.5, .7, 1.0), .4, emit=0.0)
box("ph_screen", (.064, .136, .001), (0, 0, .0052), glow, 0, phone)
GLOW = glow.node_tree.nodes["Principled BSDF"].inputs["Emission Strength"]
MID = V(.02, -.2, 1.13)

LINE = {i: l for i, l in enumerate(dlg)}
S = lambda i: LINE[i]["start"]
E = lambda i: LINE[i]["start"] + LINE[i]["dur"]

cam = bpy.data.objects.new("c", bpy.data.cameras.new("c")); sc.collection.objects.link(cam); sc.camera = cam
# name: camera from, to, look from, look to, lens (framings proven in the teaser)
VIEW = {
    "wide_in": (V(.55, -4.5, 1.6), V(.25, -3.9, 1.55), V(.22, 0, 1.05), V(.03, 0, 1.15), 47),
    "two": (V(.02, -3.25, 1.52), V(.02, -2.95, 1.5), V(.01, 0, 1.24), V(.01, 0, 1.28), 52),
    "two_l": (V(-.7, -3.0, 1.55), V(-.5, -2.9, 1.52), V(.02, 0, 1.26), V(.02, 0, 1.28), 52),
    "d_close": (V(-.55, -1.75, 1.66), V(-.45, -1.62, 1.65), V(.33, 0, 1.52), V(.34, 0, 1.53), 66),
    "d_med": (V(-.75, -2.3, 1.55), V(-.6, -2.1, 1.53), V(.28, 0, 1.34), V(.3, 0, 1.36), 62),
    "b_close": (V(.62, -1.35, 1.62), V(.56, -1.25, 1.62), V(-.3, .03, 1.53), V(-.3, .03, 1.53), 70),
    "b_med": (V(.55, -1.75, 1.55), V(.42, -1.55, 1.57), V(-.24, -.02, 1.38), V(-.27, 0, 1.44), 56),
    "out": (V(.05, -3.0, 1.55), V(.05, -3.8, 1.55), V(.0, 0, 1.18), V(.0, 0, 1.15), 50),
}
# one framing per beat: cuts fall just before the line they serve
CUTS = [(0, "wide_in"), (3.4, "b_med"), (S(1) - .3, "two"), (S(2) - .25, "d_close"), (S(3) - .5, "b_close"), (S(4) - .4, "two_l"),
        (S(5) - .2, "d_med"), (S(6) - .3, "two"), (S(7) - .2, "d_close"), (S(8) - .3, "b_med"), (S(9) - .2, "d_med"),
        (S(10) - .3, "b_close"), (S(11) - .2, "two"), (S(12) - .3, "b_med"), (S(13) - .3, "d_med"), (S(14) - .3, "b_close"),
        (S(15) - .3, "two_l"), (S(16) - .2, "d_close"), (S(17) - .35, "b_close"), (E(17) + .5, "out")]

HAND = S(4) - .2                       # Dimas hands the case file over as he introduces the victim
OUT_PHONE = S(13) - 1.2                # and brings out the phone before the last clue
B_BLINK = [1.3 + 3.4 * i + (.5 if i % 3 == 1 else 0) for i in range(27)]
D_BLINK = [.8 + 2.9 * i + (.6 if i % 4 == 2 else 0) for i in range(31)]


def pose_all(f, t):
    u = walk_u(t)
    walking = smooth(WALK0, WALK0 + .25, t) * (1 - smooth(WALK1 - .25, WALK1, t))
    sway_b, sway_d = .006 * math.sin(t * .9), .005 * math.sin(t * .77 + 2)
    D.rig.location = D_START.lerp(D_END, u) + V(sway_d * smooth(3, 4, t), 0, -.016 * walking * abs(math.cos(math.pi * u * (STEPS + 1))) - .022)
    D.rig.rotation_euler.z = track(t, [(0, math.radians(-74)), (2.0, math.radians(-74)), (2.9, DYAW)])
    B.rig.location = V(-.33 + sway_b, .05, -.018 + .002 * math.sin(t * 1.8))
    B.rig.rotation_euler.z = BYAW
    bpy.context.view_layer.update()
    for a in (B, D):
        a.rig.keyframe_insert("location", frame=f); a.rig.keyframe_insert("rotation_euler", frame=f)

    carry = D.rig.location + V(-.2, -.24, 1.1)
    read = B.rig.location + V(.27, -.2, 1.12)
    up = window(t, S(12) - .4, E(12) + .8, .7)          # Bram lifts the file to read the back of it
    fp = carry.lerp(MID, smooth(HAND, HAND + .9, t)).lerp(read, smooth(HAND + 1.7, HAND + 2.5, t)) + V(0, 0, .07 * up)
    folder.location = fp
    folder.rotation_euler = (track(t, [(0, 0.0), (HAND + 1.8, 0.0), (HAND + 2.6, -.32)]) - .12 * up, 0,
                             track(t, [(0, -.45), (HAND, -.45), (HAND + .9, 0.0), (HAND + 1.7, 0.0), (HAND + 2.5, .42)]))
    folder.keyframe_insert("location", frame=f); folder.keyframe_insert("rotation_euler", frame=f)
    R = folder.rotation_euler.to_matrix()
    grip_d = fp + R @ V(.2, -.018, -.055)
    grip_b = fp + R @ V(-.2, .028, -.06)
    d_holds = 1 - smooth(HAND + 1.75, HAND + 2.5, t)
    b_holds = smooth(HAND + .6, HAND + 1.4, t)

    fwd_d = D.rig.rotation_euler.to_matrix() @ V(0, -1, 0)
    side_d = D.rig.rotation_euler.to_matrix() @ V(-1, 0, 0)
    fwd_b = B.rig.rotation_euler.to_matrix() @ V(0, -1, 0)
    swing = math.sin(math.pi * u * (STEPS + 1)) * .09 * walking
    # open-handed gesture while making a point
    g_d = max(window(t, S(2), E(2) + .5), window(t, S(7), E(7) + .4), window(t, S(9), E(9) + .4), window(t, S(13), E(13) + .5))
    g_b = max(window(t, S(1) + .8, E(1) + .3), window(t, S(10) + .3, E(10) + .4), window(t, S(14) + .2, E(14) + .5))
    ph = smooth(OUT_PHONE, OUT_PHONE + 1.0, t)          # left hand comes up with the phone
    hd = {"L": rest_hand(D, "L", swing).lerp(grip_d, d_holds), "R": rest_hand(D, "R", -swing)}
    hd["R"] = hd["R"].lerp(D.rig.location + side_d * .2 + fwd_d * .28 + V(0, 0, 1.1), g_d * (1 - d_holds))
    hd["L"] = hd["L"].lerp(D.rig.location - side_d * .12 + fwd_d * .27 + V(0, 0, 1.12), ph)
    hb = {"R": rest_hand(B, "R").lerp(grip_b, b_holds), "L": rest_hand(B, "L")}
    B_free = B.rig.location + B.rig.rotation_euler.to_matrix() @ V(.12, -.21, 1.02)
    hb["L"] = hb["L"].lerp(B_free, g_b)

    # heads: look at the partner, at the file when reading, at the phone when it lights
    b_down = max(window(t, 0, 3.2, .8), window(t, HAND + 2.4, S(10) - .6, .6) * .9, up, window(t, S(15) + .2, E(16) + .4, .5) * .55)
    d_down = max(window(t, S(6) + 2.0, E(6), .5) * .6, window(t, S(15) - .6, E(16) - .3, .5))
    lean_b = .03 + .03 * up + .045 * window(t, S(17) - .2, E(17) + .3)
    B.pose(f, turn=math.radians(14) + .03 * math.sin(t * .63) - .2 * up, nod=.24 * b_down - .02, lean=lean_b,
           grips={"R": (R @ V(1, .1, .1), b_holds), "L": (fwd_b + V(0, 0, .3), g_b)}, hands=hb, feet=feet_for(B, t))
    D.pose(f, turn=math.radians(-4) + .035 * math.sin(t * .71 + 1) - .05 * window(t, S(2), E(2) + .6),
           nod=.2 * d_down + .06 * window(t, S(6), S(6) + 1.2),
           lean=track(t, [(0, .03), (HAND, .03), (HAND + .9, .09), (HAND + 2, .02)]),
           hands=hd, grips={"L": (R @ V(-1, .1, .1), d_holds) if t < OUT_PHONE else (fwd_d, ph), "R": (fwd_d + V(0, 0, .25), g_d)},
           feet=feet_for(D, t))
    B.face(f, t, B_BLINK, .8 * window(t, S(2), E(2) + .7) + .8 * window(t, S(17) - .2, E(17) + .6),
           frown=max(window(t, S(10) - .3, E(12) + .5), window(t, S(14), E(14) + .5)))
    D.face(f, t, D_BLINK, max(.8 * window(t, S(2), E(2) + .5), .9 * window(t, S(15), E(16) + .5), .5 * window(t, S(17), E(17) + 1)))

    bpy.context.view_layer.update()
    hand = D.rig.matrix_world @ D.rig.pose.bones["hand.L"].head
    phone.location = hand + fwd_d * .055 + side_d * -.012 + V(0, 0, .085)      # upright: its lower end sits in the closed fingers
    phone.rotation_euler = (math.pi / 2 - .12, 0, D.rig.rotation_euler.z)     # screen turned to Bram
    phone.scale = (1, 1, 1) if t >= OUT_PHONE + .5 else (0, 0, 0)
    ring = window(t, S(15) - .25, 90, .15)
    GLOW.default_value = 1.4 * ring
    for d_ in ("location", "rotation_euler", "scale"):
        phone.keyframe_insert(d_, frame=f)
    GLOW.keyframe_insert("default_value", frame=f)

    name, start, end = CUTS[0][1], 0.0, N / FPS
    for i, (at, v) in enumerate(CUTS):
        if t >= at:
            name, start, end = v, at, CUTS[i + 1][0] if i + 1 < len(CUTS) else N / FPS
    p0, p1, l0, l1, lens = VIEW[name]
    q = smooth(start, end, t)
    cam.location = p0.lerp(p1, q)
    cam.rotation_euler = (l0.lerp(l1, q) - cam.location).to_track_quat("-Z", "Y").to_euler()
    cam.data.lens = lens
    cam.keyframe_insert("location", frame=f); cam.keyframe_insert("rotation_euler", frame=f); cam.data.keyframe_insert("lens", frame=f)


for f in range(1, N + 1):
    pose_all(f, (f - 1) / FPS)

if os.environ.get("CHECK"):  # physics gate: feet planted, wrists on their targets, bodies and file apart
    slide, miss, gap, last = 0.0, 0.0, 9.0, {}
    for f in range(1, N + 1, 2):
        sc.frame_set(f)
        t = (f - 1) / FPS
        for a in (B, D):
            M = a.rig.matrix_world
            tgt = feet_for(a, t)
            for s_ in "LR":
                ankle = M @ a.rig.pose.bones[f"shin.{s_}"].tail
                miss = max(miss, (ankle - tgt[s_]).length)
                key = (a.name, s_)
                planted = tgt[s_].z <= a.rest[f"foot.{s_}"][0].z + 1e-4
                if planted and key in last and (tgt[s_] - last[key][0]).length < 1e-5:
                    slide = max(slide, (ankle - last[key][1]).length)
                last[key] = (tgt[s_].copy(), ankle.copy()) if planted else (V(1e3, 0, 0), ankle.copy())
        for a in (B, D):                                   # file never enters a torso
            chest = a.rig.matrix_world @ a.rig.pose.bones["chest2"].head
            gap = min(gap, (folder.matrix_world.translation - chest).length)
    print("CHECK foot_slide %.1f mm, foot_miss %.1f mm, file-to-chest %.0f mm" % (slide * 1000, miss * 1000, gap * 1000))
    sys.exit(0)

frames = [int(v) for v in sys.argv[3].split(",")] if len(sys.argv) > 3 else range(1, N + 1)
render(sc, frames, OUT, [__file__, os.path.join(ENV_DIR, "env.py"), os.path.join(HERE, "build/env.json"), os.path.join(TOOLS, "actor.py"),
                         os.path.join(BLENDS, "bram.blend"), os.path.join(BLENDS, "dimas.blend")], os.environ.get("QUALITY", "standard"))
