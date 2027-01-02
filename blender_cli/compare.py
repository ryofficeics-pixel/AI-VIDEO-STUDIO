#!/usr/bin/env python3
"""Sheet for review: approved Bram on top, then each local model (turnaround + faces). Needs Pillow.
Usage: compare.py <out_dir> <sheet.png> <id>..."""
import os, sys
from PIL import Image, ImageDraw

VIEWS = ["turn_front", "turn_three_quarter", "turn_left", "turn_back", "face_neutral", "face_A", "face_Smile", "sil_turn_front", "sil_turn_left"]
H = 480


def row(out, cid):
    cells = []
    for v in VIEWS:
        p = os.path.join(out, cid, "renders", v + ".png")
        if os.path.exists(p):
            im = Image.open(p).convert("RGB")
            cells.append(im.resize((im.width * H // im.height, H)))
    strip = Image.new("RGB", (max(sum(c.width for c in cells), 600), H), (40, 40, 40))
    x = 0
    for c in cells:
        strip.paste(c, (x, 0)); x += c.width
    ImageDraw.Draw(strip).text((8, 8), cid + ("" if cells else ": NO RENDERS"), fill=(255, 255, 0))
    return strip


def sheet(out, target, ids):
    rows = [row(out, c) for c in ids]
    page = Image.new("RGB", (max(r.width for r in rows), (H + 6) * len(rows)), (255, 255, 255))
    for i, r in enumerate(rows):
        page.paste(r, (0, i * (H + 6)))
    page.save(target)


if __name__ == "__main__":
    sheet(sys.argv[1], sys.argv[2], sys.argv[3:])
