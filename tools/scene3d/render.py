"""Shared render step: device auto-detect, quality profiles, content-hash frame cache, resume."""
import glob, hashlib, os, time
import bpy

# samples 12 + threshold .05: 37% faster than the previous 20 samples, SSIM .9952 vs .9962 against a 128-sample reference
QUALITY = {"draft": dict(samples=6, threshold=.1, scale=50), "standard": dict(samples=12, threshold=.05, scale=100),
           "high": dict(samples=32, threshold=.01, scale=100)}


def device(sc):
    prefs = bpy.context.preferences.addons["cycles"].preferences
    for kind in ("OPTIX", "CUDA", "HIP", "ONEAPI", "METAL"):
        try:
            prefs.compute_device_type = kind
            prefs.get_devices()
        except TypeError:
            continue
        gpus = [d for d in prefs.devices if d.type == kind]
        if gpus:
            for d in prefs.devices:
                d.use = d.type == kind
            sc.cycles.device = "GPU"
            return kind
    sc.cycles.device = "CPU"
    return "CPU"


def signature(files, quality):
    h = hashlib.sha256(quality.encode())
    for f in sorted(files):
        h.update(open(f, "rb").read())
    return h.hexdigest()[:16]


def render(sc, frames, out, inputs, quality):
    q = QUALITY[quality]
    sc.render.engine = "CYCLES"
    sc.cycles.samples, sc.cycles.adaptive_threshold = q["samples"], q["threshold"]
    sc.cycles.adaptive_min_samples = min(4, q["samples"])
    sc.cycles.use_denoising, sc.cycles.max_bounces = True, 4
    sc.render.use_persistent_data = True
    sc.render.resolution_x, sc.render.resolution_y, sc.render.resolution_percentage = 720, 1280, q["scale"]
    sc.view_settings.view_transform = "AgX"
    sc.view_settings.look = "AgX - Medium High Contrast"
    sc.view_settings.exposure = .2
    print("device", device(sc), "quality", quality, flush=True)
    os.makedirs(out, exist_ok=True)
    sig, stamp = signature(inputs, quality), os.path.join(out, "signature")
    if os.path.exists(stamp) and open(stamp).read() != sig:      # inputs changed: cached frames are stale
        for f in glob.glob(os.path.join(out, "f*.png")):
            os.remove(f)
    open(stamp, "w").write(sig)
    for f in frames:
        path = os.path.join(out, f"f{f:04d}.png")
        if os.path.exists(path):
            continue
        t0 = time.time()
        sc.frame_set(f)
        sc.render.filepath = path + ".part.png"                  # an interrupted frame never counts as done
        bpy.ops.render.render(write_still=True)
        os.replace(sc.render.filepath, path)
        print("frame", f, round(time.time() - t0, 2), "s", flush=True)
