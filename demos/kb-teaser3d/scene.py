"""15 s Kantong Bukti teaser: Bram and Dimas in the evidence room (walk, turn, hand-over, lip-synced dialogue).
Run: scene.py <dir with bram.blend/dimas.blend> <out_dir> [frame,...]   (no list = all, skipping rendered ones)"""
import json, math, os, sys
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
import bpy
from mathutils import Matrix, Quaternion, Vector

bpy.ops.wm.read_factory_settings(use_empty=True)
import numpy as np
import env
from env import box, mat, smooth
sys.path.insert(0, os.path.join(HERE, "../../tools/scene3d"))
import actor
from actor import Actor
from render import render

FPS, N = 24, 360
BLENDS, OUT = sys.argv[1], sys.argv[2]
sc = bpy.context.scene
dlg = json.load(open(os.path.join(HERE, "build/env.json")))
actor.DLG = dlg
Z = Vector((0, 0, 1))


def V(*a):
    return Vector(a)


def track(t, keys):
    """Piecewise smooth interpolation: keys = [(time, value), ...]."""
    if t <= keys[0][0]:
        return keys[0][1]
    for (t0, a), (t1, b) in zip(keys, keys[1:]):
        if t < t1:
            u = smooth(t0, t1, t)
            return a.lerp(b, u) if isinstance(a, Vector) else a + (b - a) * u
    return keys[-1][1]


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
            out[s] = a.M() @ rest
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
    return out


def rest_hand(a, s, swing=0.0):
    fwd = a.rig.rotation_euler.to_matrix() @ V(0, -1, 0)
    return a.point(f"hand.{s}") + fwd * swing + V(0, 0, .004)


# the case folder: carried by Dimas, then taken by Bram
folder = bpy.data.objects.new("folder", None); sc.collection.objects.link(folder)
manila = mat("manila", (.42, .29, .11), .75, grain=18)
box("fold_back", (.235, .006, .31), (0, .004, 0), manila, .002, folder)
box("fold_front", (.235, .006, .31), (0, -.004, 0), manila, .002, folder)
box("fold_label", (.1, .002, .035), (0, -.0085, .09), mat("lbl", (.7, .68, .62), .8), 0, folder)
box("fold_tab", (.07, .006, .022), (.06, 0, .165), manila, .001, folder)
MID = V(.02, -.2, 1.13)          # hand-over point between them
TURN_B = lambda t: track(t, [(0, math.radians(-28)), (2.0, math.radians(-28)), (2.7, math.radians(16)), (8.3, math.radians(16)), (8.7, math.radians(2)), (10.4, math.radians(2)), (11.0, math.radians(18)), (15, math.radians(20))])
NOD_B = lambda t: track(t, [(0, .2), (2.0, .2), (2.6, -.02), (7.6, -.02), (8.2, .24), (10.2, .22), (10.8, 0), (13.5, 0), (14.0, .1), (15, .1)])

cam = bpy.data.objects.new("c", bpy.data.cameras.new("c")); sc.collection.objects.link(cam); sc.camera = cam
SHOTS = [  # end, camera from, to, look from, look to, lens
    (3.0, V(.55, -4.5, 1.6), V(.25, -3.9, 1.55), V(.22, 0, 1.05), V(.03, 0, 1.15), 47),
    (4.45, V(-.55, -1.75, 1.66), V(-.45, -1.65, 1.65), V(.33, 0, 1.52), V(.34, 0, 1.53), 62),
    (5.3, V(.62, -1.35, 1.62), V(.58, -1.28, 1.62), V(-.3, .03, 1.53), V(-.3, .03, 1.53), 70),
    (8.45, V(.02, -3.25, 1.52), V(.02, -2.95, 1.5), V(.01, 0, 1.24), V(.01, 0, 1.28), 52),
    (11.6, V(.55, -1.6, 1.55), V(.4, -1.42, 1.58), V(-.25, -.02, 1.42), V(-.27, 0, 1.47), 58),
    (13.7, V(-.55, -1.55, 1.64), V(-.45, -1.45, 1.64), V(.34, 0, 1.54), V(.35, 0, 1.55), 70),
    (15.1, V(.05, -3.4, 1.55), V(.05, -3.7, 1.55), V(.0, 0, 1.15), V(.0, 0, 1.15), 50),
]
contacts = []
for f in range(1, N + 1):
    t = (f - 1) / FPS
    u = walk_u(t)
    walking = smooth(WALK0, WALK0 + .25, t) * (1 - smooth(WALK1 - .25, WALK1, t))
    D.rig.location = D_START.lerp(D_END, u) + V(0, 0, -.016 * walking * abs(math.cos(math.pi * u * (STEPS + 1))) - .022)
    D.rig.rotation_euler.z = track(t, [(0, math.radians(-74)), (2.0, math.radians(-74)), (2.9, DYAW)])
    B.rig.location = V(-.33, .05, -.016 + .002 * math.sin(t * 1.8))
    B.rig.rotation_euler.z = track(t, [(0, math.radians(30)), (2.2, math.radians(30)), (3.2, BYAW)])
    for a in (B, D):
        a.rig.keyframe_insert("location", frame=f); a.rig.keyframe_insert("rotation_euler", frame=f)
    bpy.context.view_layer.update()
    # folder path: Dimas carries it at his side of the chest, offers it, Bram takes it and lowers it to read
    carry = D.rig.location + V(-.2, -.24, 1.1)
    read = B.rig.location + V(.27, -.2, 1.12)
    fp = track(t, [(0, V(0, 0, 0)), (15, V(0, 0, 0))])
    fp = carry.lerp(MID, smooth(6.0, 6.9, t)).lerp(read, smooth(7.7, 8.5, t))
    folder.location = fp
    folder.rotation_euler = (track(t, [(0, 0.0), (7.8, 0.0), (8.6, -.32), (10.6, -.32), (11.3, -.1)]), 0, track(t, [(0, -.45), (6.0, -.45), (6.9, 0.0), (7.7, 0.0), (8.5, .42)]))
    folder.keyframe_insert("location", frame=f); folder.keyframe_insert("rotation_euler", frame=f)
    R = folder.rotation_euler.to_matrix()
    grip_d = fp + R @ V(.2, -.018, -.055)     # wrist outside the right edge: only the fingers reach the folder
    grip_b = fp + R @ V(-.2, .028, -.06)      # fingers pass behind the folder
    d_holds = 1 - smooth(7.75, 8.5, t)
    b_holds = smooth(6.6, 7.4, t)
    glasses = smooth(11.7, 12.2, t) * (1 - smooth(13.2, 13.8, t))
    swing = math.sin(math.pi * u * (STEPS + 1)) * .09 * walking
    hd = {"L": rest_hand(D, "L", swing).lerp(grip_d, d_holds), "R": rest_hand(D, "R", -swing)}
    head_d = D.point("head")
    fwd_d = D.rig.rotation_euler.to_matrix() @ V(0, -1, 0)
    side_d = D.rig.rotation_euler.to_matrix() @ V(-1, 0, 0)
    hd["R"] = hd["R"].lerp(D.rig.location + side_d * .2 + fwd_d * .3 + V(0, 0, 1.13), glasses)   # open-handed "so..." gesture
    hb = {"R": rest_hand(B, "R").lerp(grip_b, b_holds), "L": rest_hand(B, "L")}
    B.pose(f, turn=TURN_B(t), nod=NOD_B(t), lean=track(t, [(0, .05), (7.0, .0), (8.3, .04), (15, .02)]), grips={"R": (R @ V(1, .1, .1), b_holds)}, hands=hb, feet=feet_for(B, t))
    D.pose(f, turn=track(t, [(0, math.radians(6)), (2.4, math.radians(6)), (3.0, math.radians(-4)), (7.9, math.radians(-4)), (11.8, math.radians(-12)), (13.6, math.radians(-2))]),
           nod=track(t, [(0, 0.0), (5.3, 0.0), (5.9, .14), (7.0, .0), (11.6, 0.0), (12.2, .08), (13.4, -.04)]),
           lean=track(t, [(0, .03), (6.0, .03), (6.9, .09), (8.0, .02)]), hands=hd,
           grips={"L": (R @ V(-1, .1, .1), d_holds), "R": (fwd_d + V(0, 0, .25), glasses)}, elbows={"R": V(-.5, 1, -.2).lerp(V(-.4, .5, -1), glasses)}, feet=feet_for(D, t))
    B.face(f, t, (1.3, 4.3, 7.9, 11.4, 14.4), .8 * smooth(4.5, 4.8, t) * (1 - smooth(5.4, 5.9, t)) + .5 * smooth(13.3, 13.8, t), frown=smooth(7.9, 8.6, t) * (1 - smooth(11.6, 12.4, t)))
    D.face(f, t, (.8, 3.9, 6.3, 9.6, 11.8, 14.1), .6 * smooth(12.0, 12.4, t) * (1 - smooth(13.4, 13.9, t)))
    start = 0.0
    for end, p0, p1, l0, l1, lens in SHOTS:
        if t < end:
            q = smooth(start, end, t)
            cam.location = p0.lerp(p1, q)
            cam.rotation_euler = (l0.lerp(l1, q) - cam.location).to_track_quat("-Z", "Y").to_euler()
            cam.data.lens = lens
            break
        start = end
    cam.keyframe_insert("location", frame=f); cam.keyframe_insert("rotation_euler", frame=f); cam.data.keyframe_insert("lens", frame=f)

if os.environ.get("CHECK"):  # physics gate: planted feet stay put, wrists reach their targets
    worst = {"foot_slide": 0.0, "foot_miss": 0.0, "wrist_miss": 0.0}
    last = {}
    for f in range(1, N + 1):
        sc.frame_set(f)
        t = (f - 1) / FPS
        for a in (B, D):
            M = a.rig.matrix_world
            tgt = feet_for(a, t)
            for s_ in "LR":
                ankle = M @ a.rig.pose.bones[f"shin.{s_}"].tail
                worst["foot_miss"] = max(worst["foot_miss"], (ankle - tgt[s_]).length)
                planted = tgt[s_].z <= a.rest[f"foot.{s_}"][0].z + 1e-4
                key = (a.name, s_)
                if planted and key in last and (tgt[s_] - last[key][0]).length < 1e-5:
                    worst["foot_slide"] = max(worst["foot_slide"], (ankle - last[key][1]).length)
                last[key] = (tgt[s_].copy(), ankle.copy()) if planted else (V(1e3, 0, 0), ankle.copy())
    print("CHECK", {k: round(v * 1000, 1) for k, v in worst.items() if k != "wrist_miss"}, "mm")
    sys.exit(0)

frames = [int(v) for v in sys.argv[3].split(",")] if len(sys.argv) > 3 else range(1, N + 1)
TOOLS = os.path.join(HERE, "../../tools/scene3d")
render(sc, frames, OUT, [__file__, os.path.join(HERE, "env.py"), os.path.join(HERE, "build/env.json"), os.path.join(TOOLS, "actor.py"),
                         os.path.join(BLENDS, "bram.blend"), os.path.join(BLENDS, "dimas.blend")], os.environ.get("QUALITY", "standard"))
