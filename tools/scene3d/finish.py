"""Frames + dialogue -> final mp4: burned-in subtitles, end title, voices over a quiet room tone.
Usage: finish.py <scene_dir> <frames_dir> <out.mp4>. scene_dir/cards.json: [[start, end, title, sub]]."""
import glob, json, os, shutil, subprocess, sys, tempfile
from PIL import Image, ImageDraw, ImageFont

HERE = os.path.abspath(sys.argv[1])
cfg = json.load(open(os.path.join(HERE, "cards.json")))
FPS, N = 24, cfg["frames"]
SECONDS = N / FPS
dlg = json.load(open(os.path.join(HERE, "build/env.json")))
frames = sorted(glob.glob(os.path.join(sys.argv[2], "f*.[pj]*g")))
assert len(frames) == N, f"{len(frames)} frames, need {N}"
BOLD = "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf"
sub, big, small = (ImageFont.truetype(BOLD, s) for s in (34, 70, 32))
NAMES = {"bram": "BRAM", "dimas": "DIMAS"}


def wrap(d, text, font, width):
    lines, cur = [], ""
    for w in text.split():
        t = (cur + " " + w).strip()
        if d.textlength(t, font=font) > width and cur:
            lines.append(cur); cur = w
        else:
            cur = t
    return lines + [cur]


with tempfile.TemporaryDirectory() as tmp:
    for i, path in enumerate(frames):
        t = i / FPS
        im = Image.open(path).convert("RGBA")
        layer = Image.new("RGBA", im.size)
        d = ImageDraw.Draw(layer)
        for ln in dlg:
            if ln["start"] <= t < ln["start"] + ln["dur"] + .35:
                rows = wrap(d, ln.get("sub", ln["text"]), sub, 620)
                y = 1040
                d.text((360, y - 46), NAMES[ln["who"]], font=small, fill=(232, 190, 110, 255), anchor="mm", stroke_width=3, stroke_fill="black")
                for r in rows:
                    d.text((360, y), r, font=sub, fill="white", anchor="mm", stroke_width=4, stroke_fill="black")
                    y += 44
        for start, end, title, under in cfg["cards"]:
            a = max(0, min(1, (t - start) / .35, (end - t) / .35 if end < SECONDS else 1))
            if a:
                d.text((360, 250), title, font=big, fill=(255, 255, 255, int(255 * a)), anchor="mm", stroke_width=4, stroke_fill=(0, 0, 0, int(255 * a)))
                d.text((360, 320), under, font=small, fill=(232, 190, 110, int(255 * a)), anchor="mm", stroke_width=3, stroke_fill=(0, 0, 0, int(255 * a)))
        im.alpha_composite(layer)
        im.convert("RGB").save(os.path.join(tmp, f"{i:04d}.png"), compress_level=1)
    cmd = ["ffmpeg", "-y", "-v", "error", "-framerate", str(FPS), "-i", os.path.join(tmp, "%04d.png")]
    for i, ln in enumerate(dlg):
        cmd += ["-i", os.path.join(HERE, f"build/{i}.wav")]
    cmd += ["-f", "lavfi", "-t", str(SECONDS), "-i", "anoisesrc=color=brown:amplitude=0.05:sample_rate=48000"]
    graph = "".join(f"[{i + 1}:a]aresample=48000,adelay={int(ln['start'] * 1000)}:all=1[v{i}];" for i, ln in enumerate(dlg))
    graph += f"[{len(dlg) + 1}:a]lowpass=f=400,volume=0.25[room];" + "".join(f"[v{i}]" for i in range(len(dlg)))
    graph += f"[room]amix=inputs={len(dlg) + 1}:normalize=0,apad,atrim=0:{SECONDS},loudnorm=I=-16:TP=-1.5:LRA=11,aresample=48000[a]"
    cmd += ["-filter_complex", graph, "-map", "0:v", "-map", "[a]", "-c:v", "libx264", "-crf", "17", "-pix_fmt", "yuv420p", "-c:a", "aac", "-b:a", "192k", "-t", str(SECONDS), sys.argv[3]]
    subprocess.run(cmd, check=True)
print("ok", sys.argv[3])
