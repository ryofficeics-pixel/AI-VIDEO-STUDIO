"""Paint skin over grey reference background projected between the fingers. Run once per bare-handed model:
python tools/image3d/fix_hands.py <model.blend>   (needs bpy; idempotent)"""
import sys
import bpy
import numpy as np

path = sys.argv[1]
bpy.ops.wm.open_mainfile(filepath=path)
o = bpy.data.objects["body"]; me = o.data
nt = me.materials[0].node_tree
if "hand_fix" not in nt.nodes:
    groups = {g.index: g.name for g in o.vertex_groups}
    hand = np.array([sum(g.weight for g in v.groups if groups[g.group].startswith("hand")) > .3 for v in me.vertices], np.float32)
    me.attributes.new("hand", "FLOAT", "POINT").data.foreach_set("value", hand)
    bsdf = nt.nodes["Principled BSDF"]
    base = bsdf.inputs["Base Color"].links[0].from_socket
    hsv = nt.nodes.new("ShaderNodeSeparateColor"); hsv.mode = "HSV"; nt.links.new(base, hsv.inputs[0])
    grey = nt.nodes.new("ShaderNodeMapRange"); grey.inputs["From Min"].default_value, grey.inputs["From Max"].default_value = .3, .5
    grey.inputs["To Min"].default_value, grey.inputs["To Max"].default_value = 1, 0
    nt.links.new(hsv.outputs[1], grey.inputs["Value"])
    at = nt.nodes.new("ShaderNodeAttribute"); at.attribute_name = "hand"
    fac = nt.nodes.new("ShaderNodeMath"); fac.operation = "MULTIPLY"
    nt.links.new(at.outputs["Fac"], fac.inputs[0]); nt.links.new(grey.outputs["Result"], fac.inputs[1])
    # skin colour: median of the warm pixels in the middle of the face close-up (stored sRGB -> linear)
    img = bpy.data.images["face.png"]
    w, h = img.size
    px = np.array(img.pixels, np.float32).reshape(h, w, 4)[h // 4: 3 * h // 4, w // 3: 2 * w // 3, :3].reshape(-1, 3)
    px = px[(px[:, 0] > px[:, 2] * 1.3) & (px[:, 0] > .25)]
    skin = np.median(px, 0) * .9
    skin = np.where(skin <= .04045, skin / 12.92, ((skin + .055) / 1.055) ** 2.4)
    mix = nt.nodes.new("ShaderNodeMix"); mix.data_type = "RGBA"; mix.name = "hand_fix"
    nt.links.new(fac.outputs[0], mix.inputs[0]); nt.links.new(base, mix.inputs[6]); mix.inputs[7].default_value = (*skin, 1)
    nt.links.new(mix.outputs[2], bsdf.inputs["Base Color"])
    bpy.ops.wm.save_as_mainfile(filepath=path, compress=True)
    print("fixed", int(hand.sum()), "hand vertices")
