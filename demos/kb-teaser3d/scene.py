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

FPS, N = 24, 360
BLENDS, OUT = sys.argv[1], sys.argv[2]
sc = bpy.context.scene
dlg = json.load(open(os.path.join(HERE, "build/env.json")))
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


class Actor:
    def __init__(self, name, pos, yaw):
        with bpy.data.libraries.load(os.path.join(BLENDS, name + ".blend")) as (src, dst):
            dst.objects = [n for n in ("body", "rig", "mouth", "glasses") if n in src.objects]
        objs = dst.objects
        for o in objs:
            sc.collection.objects.link(o)
        parts = [o.name.split(".")[0] for o in objs]
        self.body, self.rig = objs[parts.index("body")], objs[parts.index("rig")]
        for o, part in zip(objs, parts):
            o.name = f"{name}_{part}"
        img = self.body.material_slots[0].material.node_tree
        for node in img.nodes:  # every texture of this actor must come from this actor's own references
            if node.type == "TEX_IMAGE":
                assert f"work_{name}" in node.image.filepath, (name, node.image.filepath)
        self.name, self.rig.location, self.rig.rotation_euler = name, pos, (0, 0, yaw)
        self.keys = self.body.data.shape_keys.key_blocks
        self.rest = {b.name: (b.head_local.copy(), b.tail_local.copy(), b.matrix_local.copy()) for b in self.rig.data.bones}
        for pb in self.rig.pose.bones:
            pb.rotation_mode = "QUATERNION"

    def M(self):  # rig -> world for the current root transform
        return Matrix.Translation(self.rig.location) @ self.rig.rotation_euler.to_matrix().to_4x4()

    def point(self, bone, tail=False):
        return self.M() @ self.rest[bone][1 if tail else 0]

    def aim(self, bone, parent_pose, head, tail):
        """Pose `bone` (rig space) so it runs head->tail; returns its pose matrix."""
        rh, rt, rm = self.rest[bone]
        q = (rt - rh).rotation_difference(tail - head)
        m = Matrix.Translation(head) @ q.to_matrix().to_4x4() @ rm.to_3x3().to_4x4()
        self.set(bone, parent_pose, m)
        return m

    def set(self, bone, parent_pose, m):
        pb = self.rig.pose.bones[bone]
        rm = self.rest[bone][2]
        if pb.parent:
            basis = (parent_pose @ self.rest[pb.parent.name][2].inverted() @ rm).inverted() @ m
        else:
            basis = rm.inverted() @ m
        pb.location, pb.rotation_quaternion = basis.to_translation(), basis.to_quaternion()

    def inherit(self, bone, parent_pose, rot=None):
        """Pose matrix of a child that follows its parent, optionally turned by a rig-space rotation about its head."""
        pb = self.rig.pose.bones[bone]
        m = parent_pose @ self.rest[pb.parent.name][2].inverted() @ self.rest[bone][2]
        if rot is not None:
            h = m.to_translation()
            m = Matrix.Translation(h) @ rot.to_matrix().to_4x4() @ Matrix.Translation(-h) @ m
        self.set(bone, parent_pose, m)
        return m

    def two_bone(self, upper, lower, parent_pose, root, target, pole):
        a = (self.rest[upper][1] - self.rest[upper][0]).length
        b = (self.rest[lower][1] - self.rest[lower][0]).length
        d = target - root
        dist = max(abs(a - b) + 1e-4, min(a + b - 1e-4, d.length))
        d.normalize()
        x = (a * a - b * b + dist * dist) / (2 * dist)
        side = pole - d * pole.dot(d)
        joint = root + d * x + side.normalized() * math.sqrt(max(a * a - x * x, 0))
        end = root + d * dist
        m1 = self.aim(upper, parent_pose, root, joint)
        m2 = self.aim(lower, m1, joint, end)
        return m2

    def pose(self, f, *, turn, nod, lean, hands, feet, grips=None, elbows=None):
        """turn/nod of the head (radians), lean of the chest, hands/feet = world targets per side.
        grips[side] = (world direction the fingers point, weight); elbows[side] = rig-space pole for the elbow."""
        inv = self.M().inverted()
        I = self.rest["spine"][2].copy()
        self.set("spine", None, I)
        chest = self.inherit("chest", I, Quaternion((1, 0, 0), lean * .5))
        chest2 = self.inherit("chest2", chest, Quaternion((1, 0, 0), lean * .5))
        neck = self.inherit("neck", chest2, Quaternion((0, 0, 1), turn * .4) @ Quaternion((1, 0, 0), nod * .4))
        self.inherit("head", neck, Quaternion((0, 0, 1), turn * .6) @ Quaternion((1, 0, 0), nod * .6))
        for s, sx in (("L", 1), ("R", -1)):
            sh = self.inherit(f"upperarm.{s}", chest2).to_translation()
            m = self.two_bone(f"upperarm.{s}", f"forearm.{s}", chest2, sh, inv @ hands[s], (elbows or {}).get(s, V(sx * .5, 1, -.2)))
            hm = self.inherit(f"hand.{s}", m)
            if grips and s in grips and grips[s][1] > 0:
                d, w = grips[s]
                wrist = hm.to_translation()
                natural = hm.to_3x3().col[1].normalized()
                aim = natural.lerp(inv.to_3x3() @ d.normalized(), w).normalized()
                hr = self.rest[f"hand.{s}"]
                self.aim(f"hand.{s}", m, wrist, wrist + aim * (hr[1] - hr[0]).length)
            hip = self.inherit(f"thigh.{s}", I).to_translation()
            m = self.two_bone(f"thigh.{s}", f"shin.{s}", I, hip, inv @ feet[s], V(0, -1, 0))
            foot = self.rest[f"foot.{s}"]
            self.aim(f"foot.{s}", m, (m @ Vector((0, (self.rest[f'shin.{s}'][1] - self.rest[f'shin.{s}'][0]).length, 0))), inv @ feet[s] + (foot[1] - foot[0]))
        for pb in self.rig.pose.bones:
            pb.keyframe_insert("rotation_quaternion", frame=f)
            pb.keyframe_insert("location", frame=f)

    def face(self, f, t, blinks, brow, frown=0.0):
        def shape(tt):                                   # (jaw, wide, round) from loudness x vowel
            for ln in dlg:
                if ln["who"] == self.name and ln["start"] <= tt < ln["start"] + ln["dur"]:
                    env_ = ln["env"][min(len(ln["env"]) - 1, int((tt - ln["start"]) * FPS))]
                    letters = [c for c in ln["text"].lower() if c.isalpha()]
                    c = letters[min(len(letters) - 1, int((tt - ln["start"]) / ln["dur"] * len(letters)))]
                    loud = min(1.0, env_ * 1.6)
                    jaw_ = loud * dict(a=1.0, o=.75, e=.6, i=.35, u=.3, m=0, b=0, p=0).get(c, .35)
                    return np.array([jaw_, loud * dict(i=1.0, e=.7, a=.25).get(c, 0), loud * dict(o=.9, u=1.0).get(c, 0)])
            return np.zeros(3)
        # weighted over neighbouring frames so the mouth glides between shapes instead of snapping
        opening, wide, rnd = sum(w * shape(t + k / FPS) for k, w in ((-2, .1), (-1, .22), (0, .36), (1, .22), (2, .1)))
        blink = max(max(0.0, 1 - abs(t - b) / .09) for b in blinks)
        for name, v in (("open", opening * .85), ("wide", wide), ("round", rnd), ("blink.L", min(1, blink * 1.3)), ("blink.R", min(1, blink * 1.3)), ("brow_up", brow), ("frown", frown)):
            self.keys[name].value = v
            self.keys[name].keyframe_insert("value", frame=f)
        return opening


BYAW, DYAW = math.radians(48), math.radians(-50)
B = Actor("bram", V(-.33, .05, 0), BYAW)
D = Actor("dimas", V(1.35, .02, 0), DYAW)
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

sc.render.engine = "CYCLES"
sc.cycles.samples = 20
sc.cycles.use_denoising = True
sc.cycles.max_bounces = 4
sc.render.use_persistent_data = True
sc.render.resolution_x, sc.render.resolution_y = 720, 1280
sc.view_settings.view_transform = "AgX"
sc.view_settings.look = "AgX - Medium High Contrast"
sc.view_settings.exposure = .2

frames = [int(v) for v in sys.argv[3].split(",")] if len(sys.argv) > 3 else range(1, N + 1)
os.makedirs(OUT, exist_ok=True)
for f in frames:
    path = os.path.join(OUT, f"f{f:04d}.png")
    if len(sys.argv) <= 3 and os.path.exists(path):
        continue
    sc.frame_set(f)
    sc.render.filepath = path
    bpy.ops.render.render(write_still=True)
    print("frame", f, flush=True)
