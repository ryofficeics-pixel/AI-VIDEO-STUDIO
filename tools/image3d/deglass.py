#!/usr/bin/env python3
"""Paint glasses out of the reference photos (glasses fuse into the face mesh; build.py adds real 3D frames).
Originals are untouched: writes <name>_noglasses.jpg. Usage: deglass.py <character_dir/spec.json>"""
import json, os, sys
import cv2
import numpy as np

spec = json.load(open(sys.argv[1])); D = os.path.dirname(sys.argv[1])
for name, g in spec["glasses"].items():
    img = cv2.imread(os.path.join(D, name))
    m = np.zeros(img.shape[:2], np.uint8)
    for poly in g["lenses"]:
        cv2.polylines(m, [np.array(poly, np.int32)], True, 255, g["width"])
    for line in g["lines"]:
        cv2.polylines(m, [np.array(line, np.int32)], False, 255, g["width"])
    cv2.imwrite(os.path.join(D, name.replace(".jpg", "_noglasses.jpg")), cv2.inpaint(img, m, 5, cv2.INPAINT_TELEA), [cv2.IMWRITE_JPEG_QUALITY, 95])
