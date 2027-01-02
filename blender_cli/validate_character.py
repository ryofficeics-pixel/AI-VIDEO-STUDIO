"""Quality gate: opens out/<id>/<id>.blend in a clean file and writes validation_<id>.json (PASS/FAIL)."""
import json, os, struct
import bpy
import numpy as np
import materials_pbr as M
import posing
import rig_and_face as R
from common import Fail

REQUIRED_BONES = ([f"DEF-{f}.0{j}.{s}" for f in posing.FINGERS for j in (1, 2, 3) for s in "LR"]
                  + ["DEF-jaw", "DEF-jaw_master", "DEF-spine.006", "DEF-teeth.B", "DEF-tongue", "jaw_master", "head"]
                  + [f"{n}.{s}" for n in ("hand_ik", "hand_fk", "foot_ik", "foot_fk", "forearm_fk", "shin_fk", "upper_arm_parent", "thigh_parent") for s in "LR"]
                  + [f"DEF-{n}.{s}.001" for n in ("upper_arm", "forearm", "thigh", "shin") for s in "LR"])


def _eval_co(o):
    e = o.evaluated_get(bpy.context.evaluated_depsgraph_get())
    me = e.to_mesh()
    a = R.mesh_co(me).copy()
    e.to_mesh_clear()
    return a


def _glb_morphs(path):
    with open(path, "rb") as f:
        head = f.read(20)
        doc = json.loads(f.read(struct.unpack("<I", head[12:16])[0]))
    names = set()
    for m in doc.get("meshes", []):
        names |= set(m.get("extras", {}).get("targetNames", []))
    return names, len(doc.get("skins", []))


def validate(cid, cfg, folder):
    blend = os.path.join(folder, f"{cid}.blend")
    if not os.path.exists(blend):
        raise Fail(f"{cid}: not built ({blend}). Run: build --char {cid}")
    bpy.ops.wm.open_mainfile(filepath=blend)
    checks, stats = {}, {}

    def check(name, ok, detail=""):
        checks[name] = {"ok": bool(ok), "detail": detail}

    objs = list(bpy.data.objects)
    meshes = [o for o in objs if o.type == "MESH"]
    rigs = [o for o in objs if o.type == "ARMATURE"]
    check("one_rig", len(rigs) == 1, str([o.name for o in rigs]))
    rig = rigs[0]
    bad = [o.name for o in objs if any(abs(v - 1) > 1e-5 for v in o.scale) or any(abs(v) > 1e-5 for v in o.rotation_euler)
           or o.location.length > 1e-5]
    check("transforms_applied", not bad, str(bad))
    check("uv_layers", all(o.data.uv_layers for o in meshes), str([o.name for o in meshes if not o.data.uv_layers]))
    loose = [i.name for i in bpy.data.images if i.type == "IMAGE" and not i.packed_file]
    check("images_packed", not loose, str(loose))
    foreign = [m.name for m in bpy.data.materials if not m.name.startswith(cid + "__") and m.name != M.CHECKER]
    check("material_names", not foreign, str(foreign))
    empty = [o.name for o in meshes if any(s.material is None for s in o.material_slots) or not o.material_slots]
    check("materials_assigned", not empty, str(empty))
    need_bones = REQUIRED_BONES
    if posing.approved(rig):                                     # mouth is shape-key driven: no jaw/teeth/tongue bones
        need_bones = [b for b in need_bones if not any(t in b for t in ("jaw", "teeth", "tongue"))]
    missing = [b for b in need_bones if b not in rig.data.bones]
    check("bones", not missing, str(missing[:10]))

    deform = {b.name for b in rig.data.bones if b.use_deform}
    worst = []
    for o in meshes:
        names = {g.index: g.name for g in o.vertex_groups}
        for v in o.data.vertices:
            s = sum(g.weight for g in v.groups if names[g.group] in deform)
            if abs(s - 1) > .01:
                worst.append(o.name); break
    check("weights_normalised", not worst, str(worst))

    body = bpy.data.objects[f"{cid}_body"]
    keys = body.data.shape_keys.key_blocks if body.data.shape_keys else []
    have = {k.name for k in keys}
    need = ["Basis", *R.SHAPES]
    base = np.array([d.co for d in keys["Basis"].data]) if "Basis" in have else None
    dead = [n for n in R.SHAPES if n in have and np.abs(np.array([d.co for d in keys[n].data]) - base).max() < 5e-4]
    check("shape_keys", set(need) <= have and not dead, f"missing={sorted(set(need) - have)} empty={dead}")

    crown = max(_eval_co(body)[:, 2].max(), 0)
    want = cfg["characters"][cid]["data"]["height_cm"] / 100
    # the skull top can be stripped only if hidden, so the body alone carries the height
    check("height", abs(crown - want) < .004, f"{crown:.4f} m, want {want:.2f} m")

    # poses: fingers must move, nothing may explode
    posing.reset(rig); bpy.context.view_layer.update()
    rest = _eval_co(body)
    e = np.array([list(ed.vertices) for ed in body.data.edges])
    L0 = np.linalg.norm(rest[e[:, 0]] - rest[e[:, 1]], axis=1)
    tip = lambda: rig.pose.bones["DEF-f_index.03.L"].tail.copy()
    t0 = tip()
    posing.curl(rig, "L", 1); bpy.context.view_layer.update()
    moved = (tip() - t0).length
    check("fingers_articulate", moved > .03, f"index tip moved {moved * 100:.1f} cm")
    posing.extreme(rig, meshes); bpy.context.view_layer.update()
    bent = _eval_co(body)
    ratio = np.linalg.norm(bent[e[:, 0]] - bent[e[:, 1]], axis=1) / np.maximum(L0, 1e-6)
    p999 = float(np.percentile(ratio[L0 > .002], 99.9))
    check("extreme_pose", np.isfinite(bent).all() and p999 < 4, f"edge stretch p99.9 = {p999:.2f}")
    posing.reset(rig); posing.shape(meshes)

    tris = 0
    for o in meshes:
        o.data.calc_loop_triangles(); tris += len(o.data.loop_triangles)
    stats["triangles"] = tris
    check("triangle_budget", tris < 200_000, str(tris))
    stats["uv_stretch_log_std"] = {o.name: M.uv_stretch(o) for o in (body,)}

    glb = os.path.join(folder, f"{cid}.glb")
    if os.path.exists(glb):
        names, skins = _glb_morphs(glb)
        check("glb_morphs_and_skin", set(R.SHAPES) <= names and skins >= 1, f"skins={skins} missing={sorted(set(R.SHAPES) - names)}")
        stats["glb_bytes"] = os.path.getsize(glb)
    stats["blend_bytes"] = os.path.getsize(blend)
    meta = os.path.join(folder, "build.json")
    if os.path.exists(meta):
        stats.update({k: v for k, v in json.load(open(meta)).items() if k.endswith("_seconds") or k in ("blender", "mpfb")})
    result = {"id": cid, "status": "PASS" if all(c["ok"] for c in checks.values()) else "FAIL", "checks": checks, "stats": stats}
    with open(os.path.join(folder, f"validation_{cid}.json"), "w") as f:
        json.dump(result, f, indent=1)
    return result
