"""Rigify control posing used by the renders, the validator and the actor adapter."""
import math
import bpy
from mathutils import Euler

FINGERS = ("thumb", "f_index", "f_middle", "f_ring", "f_pinky")


def _pb(rig, name):
    pb = rig.pose.bones.get(name)
    if pb is None:
        raise KeyError(f"rig control missing: {name}")
    return pb


def rot(rig, name, x=0.0, y=0.0, z=0.0):
    pb = _pb(rig, name)
    pb.rotation_mode = "XYZ"
    pb.rotation_euler = Euler([math.radians(a) for a in (x, y, z)])


def reset(rig):
    for pb in rig.pose.bones:
        pb.location = (0, 0, 0); pb.scale = (1, 1, 1)
        pb.rotation_quaternion = (1, 0, 0, 0); pb.rotation_euler = (0, 0, 0)


def fk(rig, on=True):
    for limb in ("upper_arm_parent", "thigh_parent"):
        for s in "LR":
            _pb(rig, f"{limb}.{s}")["IK_FK"] = 1.0 if on else 0.0


def approved(rig):
    return rig.get("kb_source") == "approved"


def curl(rig, side, amount, fingers=FINGERS):
    """0 = rest/open, 1 = fist. Approved meshes are sculpted half-curled, so they need less rotation."""
    for f in fingers:
        angles = (25, 30, 25) if f == "thumb" else (75, 90, 60)
        if approved(rig):
            angles = (10, 18, 18) if f == "thumb" else (45, 55, 35)
        for j, deg in zip((1, 2, 3), angles):
            rot(rig, f"{f}.0{j}.{side}", x=deg * amount)


def point(rig, side):
    curl(rig, side, 1, ("thumb", "f_middle", "f_ring", "f_pinky"))
    curl(rig, side, -.25 if approved(rig) else 0, ("f_index",))


def relaxed(rig, hunch=0.0):
    """Arms down from the A-pose, slightly curled fingers, optional hunched shoulders."""
    reset(rig); fk(rig)
    if approved(rig):                                            # the approved pose is already relaxed
        return
    for s, sx in (("L", 1), ("R", -1)):
        rot(rig, f"upper_arm_fk.{s}", x=-14, z=sx * -30)
        rot(rig, f"forearm_fk.{s}", x=-8)
        curl(rig, s, .18)
    if hunch:
        rot(rig, "chest", x=hunch); rot(rig, "neck", x=-hunch * .45); rot(rig, "head", x=-hunch * .4)
        for s in "LR":
            rot(rig, f"shoulder.{s}", x=hunch * .6)


def shape(objects, **values):
    for o in objects:
        if o.type == "MESH" and o.data.shape_keys:
            keys = o.data.shape_keys.key_blocks
            for k in keys[1:]:
                k.value = values.get(k.name, 0.0)


def extreme(rig, objects):
    """Shoulders up, elbows and knees fully bent, fists, mouth wide open, eyes shut."""
    reset(rig); fk(rig)
    for s, sx in (("L", 1), ("R", -1)):
        rot(rig, f"shoulder.{s}", z=sx * 18)
        rot(rig, f"upper_arm_fk.{s}", z=sx * (25 if approved(rig) else -25))
        rot(rig, f"forearm_fk.{s}", x=120)
        rot(rig, f"thigh_fk.{s}", x=-70)
        rot(rig, f"shin_fk.{s}", x=120)
        curl(rig, s, 1)
    shape(objects, A=1, Blink_L=1, Blink_R=1)
