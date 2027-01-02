"""Actor adapter for kb_blender_cli characters (Rigify rig). Same pose()/face() calls as actor.Actor.
load() reads catalog/characters_registry.json by the stable character id."""
import json, math, os
import bpy
from mathutils import Euler, Vector

REPO = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
VISEME = {"open": "A", "wide": "E", "round": "O", "blink.L": "Blink_L", "blink.R": "Blink_R", "frown": "Frown"}


def load(cid, pos=(0, 0, 0), yaw=0.0):
    with open(os.path.join(REPO, "catalog", "characters_registry.json"), encoding="utf-8") as f:
        reg = json.load(f)["characters"]
    if cid not in reg:
        raise KeyError(f"unknown character id '{cid}'. Known: {', '.join(reg)}")
    blend = os.path.join(REPO, reg[cid]["blend"])
    if not os.path.exists(blend):
        raise FileNotFoundError(f"{cid} not built: python blender_cli/kb_cli.py build --char {cid}")
    with bpy.data.libraries.load(blend) as (src, dst):
        dst.collections = [reg[cid]["collection"]]
    col = dst.collections[0]
    bpy.context.scene.collection.children.link(col)
    return RigifyActor(col, pos, yaw)


class RigifyActor:
    def __init__(self, col, pos, yaw):
        self.rig = next(o for o in col.objects if o.type == "ARMATURE")
        self.meshes = [o for o in col.objects if o.type == "MESH"]
        self.rig.location, self.rig.rotation_euler = pos, (0, 0, yaw)
        for s in "LR":                                            # IK arms and legs
            for limb in ("upper_arm_parent", "thigh_parent"):
                self.rig.pose.bones[f"{limb}.{s}"]["IK_FK"] = 0.0

    def _rot(self, f, name, x=0.0, y=0.0, z=0.0):
        pb = self.rig.pose.bones[name]
        pb.rotation_mode = "XYZ"
        pb.rotation_euler = Euler((x, y, z))
        pb.keyframe_insert("rotation_euler", frame=f)

    def _move(self, f, name, world):
        """Put a control bone at a world position."""
        bpy.context.view_layer.update()
        pb = self.rig.pose.bones[name]
        m = pb.matrix.copy()
        m.translation = self.rig.matrix_world.inverted() @ Vector(world)
        pb.matrix = m
        pb.keyframe_insert("location", frame=f)

    def pose(self, f, *, turn=0.0, nod=0.0, lean=0.0, hands=None, feet=None, grips=None, elbows=None):
        """Angles in radians; hands/feet/elbows are (left, right) world positions; grips are (left, right) 0..1."""
        self._rot(f, "chest", x=lean)
        self._rot(f, "head", x=nod, y=turn)
        for i, s in enumerate("LR"):
            if hands and hands[i] is not None:
                self._move(f, f"hand_ik.{s}", hands[i])
            if feet and feet[i] is not None:
                self._move(f, f"foot_ik.{s}", feet[i])
            if elbows and elbows[i] is not None:
                self.rig.pose.bones[f"upper_arm_parent.{s}"]["pole_vector"] = True
                self._move(f, f"upper_arm_ik_target.{s}", elbows[i])
            if grips:
                for finger in ("thumb", "f_index", "f_middle", "f_ring", "f_pinky"):
                    for j, deg in zip((1, 2, 3), (25, 30, 25) if finger == "thumb" else (75, 90, 60)):
                        self._rot(f, f"{finger}.0{j}.{s}", x=math.radians(deg) * grips[i])

    def set_shape(self, f, **values):
        for o in self.meshes:
            if o.data.shape_keys:
                for name, v in values.items():
                    k = o.data.shape_keys.key_blocks.get(name)
                    if k:
                        k.value = v
                        k.keyframe_insert("value", frame=f)

    def face(self, f, t, blinks, brow, frown=0.0, mouth=None):
        """`mouth`: {"open"|"wide"|"round": weight} from the caller's lip-sync."""
        shut = max((max(0.0, 1 - abs(t - b) / .08) for b in blinks), default=0.0)
        values = {"Blink_L": shut, "Blink_R": shut, "Frown": frown, "Shocked": max(brow, 0.0) * .4}
        for k, v in (mouth or {}).items():
            values[VISEME[k]] = v
        for k in ("A", "E", "O"):
            values.setdefault(k, 0.0)
        self.set_shape(f, **values)
