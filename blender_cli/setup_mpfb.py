"""One-time setup: the free CC0 MakeHuman asset packs into MPFB's data folder (needs internet once)."""
import os, tempfile, urllib.request, zipfile
import rig_and_face as R
from common import Fail, config

BASE = "https://files.makehumancommunity.org/"
PACKS = ("asset_packs/makehuman_system_assets/makehuman_system_assets_cc0.zip",      # ~280 MB
         "functional/faceunits01.zip", "functional/visemes02.zip")


def install():
    R.enable()
    if not R.missing_assets(config()):
        print("assets already complete:", R.data_dir())
        return
    for pack in PACKS:
        with tempfile.TemporaryDirectory() as tmp:
            zp = os.path.join(tmp, "pack.zip")
            print("downloading", BASE + pack, flush=True)
            req = urllib.request.Request(BASE + pack, headers={"User-Agent": "kb_cli"})
            with urllib.request.urlopen(req, timeout=120) as r, open(zp, "wb") as f:
                while chunk := r.read(1 << 20):
                    f.write(chunk)
            with zipfile.ZipFile(zp) as z:
                z.extractall(R.data_dir())                        # zipfile drops "..", absolute paths
    miss = R.missing_assets(config())
    if miss:
        raise Fail(f"still missing after install: {miss}")
    print("assets installed:", R.data_dir())
