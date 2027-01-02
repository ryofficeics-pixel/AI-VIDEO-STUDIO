#!/usr/bin/env python3
"""KANTONG BUKTI character CLI.
  blender --background --python-exit-code 1 --python blender_cli/kb_cli.py -- <command> [options]
  python blender_cli/kb_cli.py <command> [options]        (finds Blender itself)"""
import argparse, json, os, shutil, subprocess, sys, traceback

sys.dont_write_bytecode = True
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import common                                                    # noqa: E402
from common import Fail                                          # noqa: E402


def parser():
    ap = argparse.ArgumentParser(prog="kb_cli")
    sub = ap.add_subparsers(dest="cmd", required=True)
    sub.add_parser("doctor")
    sub.add_parser("install-assets")

    def add(name, **extra):
        p = sub.add_parser(name)
        p.add_argument("--char", required=True)
        p.add_argument("--dir", "--out", dest="dir", default=common.OUT)
        return p
    b = add("build"); b.add_argument("--no-render", action="store_true"); b.add_argument("--preset", choices=("draft", "master"), default="draft")
    add("validate")
    r = add("render")
    r.add_argument("--mode", required=True, choices=("turnaround", "closeup_face", "closeup_hand", "lineup"))
    r.add_argument("--preset", choices=("draft", "master"), default="draft")
    r.add_argument("--uv-checker", action="store_true"); r.add_argument("--silhouette", action="store_true")
    e = add("export"); e.add_argument("--format", required=True, choices=("glb", "blend", "both"))
    s = sub.add_parser("sync-catalog"); s.add_argument("--dir", default=common.OUT)
    return ap


def doctor():
    import bpy, addon_utils
    import rig_and_face as R
    ok = True

    def line(label, value, good=True):
        nonlocal ok
        ok &= good
        print(f"[{'OK' if good else 'FAIL'}] {label}: {value}")

    line("Blender", bpy.app.version_string, bpy.app.version >= (4, 2, 0))
    devs = "CPU"
    try:
        prefs = bpy.context.preferences.addons["cycles"].preferences
        prefs.get_devices()
        devs = ", ".join(sorted({f"{d.type}:{d.name}" for d in prefs.devices})) or "CPU"
    except Exception as exc:                                     # device probing varies by platform
        devs = f"CPU (probe failed: {exc})"
    line("devices", devs)
    rigify = any(m.__name__ == "rigify" for m in addon_utils.modules())
    line("rigify", "available" if rigify else "missing", rigify)
    try:
        v = R.enable()
        line("mpfb2", v)
        miss = R.missing_assets(common.config())
        line("mpfb2 CC0 assets", "complete" if not miss else f"missing {miss} in {R.data_dir()}", not miss)
    except Fail as exc:
        line("mpfb2", exc, False)
    ff = shutil.which("ffmpeg")
    print(f"[{'OK' if ff else 'WARN'}] ffmpeg: {ff or 'not on PATH (not needed by kb_cli)'}")
    line("repo", common.REPO, os.path.isdir(os.path.join(common.REPO, "tools", "scene3d")))
    return 0 if ok else 2


def own_process(*argv):
    """Export/render in a fresh Blender: reopening a file in the process that generated the rig can crash on exit."""
    import bpy
    rc = subprocess.call([bpy.app.binary_path, "--background", "--python-exit-code", "1", "--python",
                          os.path.abspath(__file__), "--", *argv])
    if rc:
        raise Fail(f"'{' '.join(argv[:3])}' failed with exit code {rc}")


def run(a):
    if a.cmd == "doctor":
        return doctor()
    if a.cmd == "install-assets":
        import setup_mpfb
        setup_mpfb.install()
        return 0
    import export_catalog as X
    cfg = common.config()
    if a.cmd == "sync-catalog":
        print("wrote", X.sync(cfg, os.path.abspath(a.dir)))
        return 0
    ids = common.char_ids(a.char)
    out = os.path.abspath(a.dir)
    import studio_render as SR
    if a.cmd == "render" and a.mode == "lineup":
        print("wrote", SR.lineup(ids, out, a.preset, a.silhouette))
        return 0
    failed = []
    for cid in ids:
        folder = os.path.join(out, cid)
        try:
            if a.cmd == "build":
                import build as B
                B.build(cid, cfg, out)
                print(f"built {cid} -> {folder}", flush=True)
                own_process("export", "--char", cid, "--format", "glb", "--dir", out)
                if not a.no_render:
                    own_process("render", "--char", cid, "--mode", "turnaround", "--preset", a.preset, "--dir", out)
            elif a.cmd == "validate":
                import validate_character as V
                res = V.validate(cid, cfg, folder)
                bad = {k: c["detail"] for k, c in res["checks"].items() if not c["ok"]}
                print(f"{res['status']} {cid} {json.dumps(bad) if bad else ''}")
                if bad:
                    failed.append(cid)
            elif a.cmd == "render":
                SR.render(cid, folder, a.mode, a.preset, a.uv_checker, a.silhouette)
            elif a.cmd == "export":
                X.export(cid, folder, a.format)
                print(f"exported {cid} ({a.format})")
        except Exception as exc:                                 # report every character, then exit non-zero
            if not isinstance(exc, Fail):
                traceback.print_exc()
            print(f"ERROR {cid}: {exc}")
            failed.append(cid)
    if a.cmd in ("build", "export", "validate") and out == common.OUT:
        X.sync(cfg, out)                                         # registry follows what is on disk
    if failed:
        print("FAILED:", ", ".join(failed))
    return 1 if failed else 0


def main():
    argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else sys.argv[1:]
    try:
        import bpy                                               # noqa: F401
    except ImportError:
        parser().parse_args(argv)                                # usage errors without starting Blender
        try:
            exe = common.find_blender()
        except Fail as exc:
            print("ERROR:", exc); return 2
        return subprocess.call([exe, "--background", "--python-exit-code", "1", "--python", os.path.abspath(__file__), "--", *argv])
    args = parser().parse_args(argv)
    try:
        return run(args)
    except Fail as exc:
        print("ERROR:", exc)
        return 2


if __name__ == "__main__":
    sys.exit(main())
