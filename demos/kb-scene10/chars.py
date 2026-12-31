"""Character factory: MakeHuman (MPFB2, CC0 assets) body, clothes, hair, face rig, ARKit face units and visemes."""
import glob, os
import bpy, addon_utils

addon_utils.enable("bl_ext.user_default.mpfb", default_set=True)
from bl_ext.user_default.mpfb.services.humanservice import HumanService
from bl_ext.user_default.mpfb.services.targetservice import TargetService

DATA = bpy.utils.extension_path_user("bl_ext.user_default.mpfb", path="data")

SPECS = {  # macro values: gender 1=male, age .5=25y .75=55y; height per series bible
    "bram": dict(height_cm=172, macro=dict(gender=1.0, age=.8, muscle=.6, weight=.78, proportions=.42),
                 skin="middleage_asian_male", hair="short02", brows="eyebrow002",
                 clothes={"male_casualsuit05": None, "shoes02": None}, tint={"male_casualsuit05": (.3, .17, .1)}, hair_tint=(.16, .15, .15)),
    "dimas": dict(height_cm=175, macro=dict(gender=1.0, age=.55, muscle=.45, weight=.34, proportions=.55),
                  skin="young_asian_male", hair="short04", brows="eyebrow001",
                  clothes={"male_casualsuit01": None, "shoes03": None}, tint={"male_casualsuit01": (.2, .24, .3)}),
}


def find(kind, name, ext):
    hit = glob.glob(os.path.join(DATA, kind, name, f"*.{ext}"))
    if not hit:
        raise FileNotFoundError(f"{kind}/{name}/*.{ext}")
    return hit[0]


def make(key):
    s = SPECS[key]
    info = TargetService.get_default_macro_info_dict()
    info.update(s["macro"])
    info["race"] = {"asian": .92, "caucasian": .08, "african": 0.0}
    body = HumanService.create_human(macro_detail_dict=info)
    body.name = key
    HumanService.set_character_skin(find("skins", s["skin"], "mhmat"), body, skin_type="GAMEENGINE")
    rig = HumanService.add_builtin_rig(body, "default")
    rig.name = key + "_rig"

    def asset(kind, name, atype):
        return HumanService.add_mhclo_asset(find(kind, name, "mhclo"), body, asset_type=atype, material_type="GAMEENGINE", subdiv_levels=0)

    parts = {n: asset("clothes", n, "Clothes") for n in s["clothes"]}
    asset("eyes", "high-poly", "Eyes")
    asset("eyebrows", s["brows"], "Eyebrows")
    asset("eyelashes", "eyelashes01", "Eyelashes")
    hair = asset("hair", s["hair"], "Hair")
    asset("teeth", "teeth_base", "Teeth")
    asset("tongue", "tongue01", "Tongue")
    tints = [(parts[n], c) for n, c in s.get("tint", {}).items()]
    if "hair_tint" in s:
        tints.append((hair, s["hair_tint"]))
    for obj, rgb in tints:
        for slot in obj.material_slots:
            nt = slot.material.node_tree
            bsdf = next(n for n in nt.nodes if n.type == "BSDF_PRINCIPLED")
            sock = bsdf.inputs["Base Color"]
            if sock.links:  # keep the fabric detail, drop its original hue
                src = sock.links[0].from_socket
                bw, mul = nt.nodes.new("ShaderNodeRGBToBW"), nt.nodes.new("ShaderNodeMixRGB")
                mul.blend_type = "MULTIPLY"
                mul.inputs[0].default_value = 1
                mul.inputs[2].default_value = (*[c * 2.2 for c in rgb], 1)
                nt.links.new(src, bw.inputs[0])
                nt.links.new(bw.outputs[0], mul.inputs[1])
                nt.links.new(mul.outputs[0], sock)
    # face shape keys: ARKit units + lip-sync visemes
    for path in sorted(glob.glob(os.path.join(DATA, "targets", "faceunits", "*.target*")) + glob.glob(os.path.join(DATA, "targets", "visemes", "*.target*"))):
        TargetService.load_target(body, path, weight=0.0, name=os.path.basename(path).split(".")[0])
    # scale to bible height, feet on the floor
    bpy.context.view_layer.update()
    top = max((body.matrix_world @ v.co).z for v in body.evaluated_get(bpy.context.evaluated_depsgraph_get()).data.vertices)
    rig.scale = [s["height_cm"] / 100 / top] * 3
    return body, rig
