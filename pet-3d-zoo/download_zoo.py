# -*- coding: utf-8 -*-
"""Download all 15 generated GLBs + preview thumbnails from result_*.json."""
import json, os, glob, requests
from PIL import Image, ImageDraw

OUT = r"D:\workSpace\java\pet-3d-zoo"
files = sorted(glob.glob(os.path.join(OUT, "result_*.json")))
print("result files:", len(files))

for rf in files:
    key = os.path.basename(rf)[len("result_"):-len(".json")]
    d = json.load(open(rf, encoding="utf-8"))
    if d.get("Status") != "DONE":
        print("SKIP", key, d.get("Status"), d.get("ErrorMessage", "")[:80])
        continue
    glb = os.path.join(OUT, f"model_{key}.glb")
    thumb = os.path.join(OUT, f"thumb_{key}.png")
    for f in d.get("ResultFile3Ds", []):
        if f["Type"].upper() == "GLB":
            if not os.path.exists(glb):
                r = requests.get(f["Url"], timeout=300); r.raise_for_status()
                open(glb, "wb").write(r.content)
                print("GLB", key, round(len(r.content)/1048576, 2), "MB", flush=True)
            p = f.get("PreviewImageUrl")
            if p and not os.path.exists(thumb):
                r = requests.get(p, timeout=180); r.raise_for_status()
                open(thumb, "wb").write(r.content)
    # make a circular thumbnail for the card grid
    if os.path.exists(thumb):
        im = Image.open(thumb).convert("RGB")
        s = min(im.size)
        im = im.crop(((im.width-s)//2, (im.height-s)//2,
                      (im.width-s)//2+s, (im.height-s)//2+s)).resize((240, 240), Image.LANCZOS)
        mask = Image.new("L", (240, 240), 0)
        ImageDraw.Draw(mask).ellipse((0, 0, 239, 239), fill=255)
        circ = Image.new("RGBA", (240, 240), (0, 0, 0, 0))
        circ.paste(im, (0, 0), mask)
        circ.save(os.path.join(OUT, f"card_{key}.png"))

print("DONE. glbs:", len(glob.glob(os.path.join(OUT, "model_*.glb"))),
      "cards:", len(glob.glob(os.path.join(OUT, "card_*.png"))))
