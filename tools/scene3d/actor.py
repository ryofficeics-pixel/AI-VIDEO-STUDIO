"""A built character (tools/image3d) placed in a scene: two-bone IK, planted feet, lip-sync, blinks."""
import math, os
import bpy
import numpy as np
from mathutils import Matrix, Quaternion, Vector

FPS = 24
DLG = []          # set by the scene: [{who, text, start, dur, env}]
sc = None         # set by the scene
V = lambda *a: Vector(a)


class Actor:
    def __init__(self, name, blends, pos, yaw):
        with bpy.data.libraries.load(os.path.join(blends, name + ".blend")) as (src, dst):
            dst.objects = [n for n in ("body", "rig", "mouth", "glasses") if n in src.objects]
        objs = dst.objects
        for o in objs:
            bpy.context.scene.collection.objects.link(o)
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
            for ln in DLG:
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
