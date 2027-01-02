"""Paths, config and errors shared by every kb_cli module."""
import glob, json, os, re, shutil

HERE = os.path.dirname(os.path.abspath(__file__))
REPO = os.path.dirname(HERE)
CONFIG = os.path.join(HERE, "characters_config.json")
OUT = os.path.join(HERE, "out")                          # git-ignored
REGISTRY = os.path.join(REPO, "catalog", "characters_registry.json")
MPFB_MIN = (2, 0, 18)


class Fail(Exception):
    """A clear, expected failure: message is shown, exit code is non-zero."""


def config():
    with open(CONFIG, encoding="utf-8") as f:
        return json.load(f)


def char_ids(arg):
    ids = list(config()["characters"])
    if arg == "all":
        return ids
    if arg not in ids:
        raise Fail(f"unknown character '{arg}'. Known: {', '.join(ids)}, all")
    return [arg]


def find_blender():
    """KB_BLENDER, then PATH, then the default Windows install folder (newest version first)."""
    for p in (os.environ.get("KB_BLENDER"), shutil.which("blender")):
        if p and os.path.exists(p):
            return p
    hits = glob.glob(r"C:\Program Files\Blender Foundation\Blender *\blender.exe")
    version = lambda p: [int(n) for n in re.findall(r"\d+", os.path.basename(os.path.dirname(p)))]
    if hits:
        return max(hits, key=version)
    raise Fail("Blender 4.2+ not found. Add it to PATH or set KB_BLENDER to blender.exe")


def lin(hex_):
    """'#RRGGBB' -> linear RGBA."""
    c = [int(hex_.lstrip("#")[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return (*[v / 12.92 if v <= .04045 else ((v + .055) / 1.055) ** 2.4 for v in c], 1.0)
