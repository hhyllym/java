# -*- coding: utf-8 -*-
"""批量优化所有 model_*.glb -> *_opt.glb（安全版：只压缩内嵌纹理，保留几何/UV/节点旋转）。

用 optimize_safe.py 而非 optimize_model.py：后者重建 trimesh.Scene 会丢失原始
节点旋转（生成模型常带 90° 旋转），导致模型躺倒。安全版只换纹理，模型姿态不变。
"""
import os, glob, subprocess, sys

OUT = r"D:\workSpace\java\pet-3d-zoo"
PY = r"C:\Users\Administrator\.workbuddy\binaries\python\envs\default\Scripts\python.exe"
OPT = os.path.join(OUT, "optimize_safe.py")

srcs = sorted(f for f in glob.glob(os.path.join(OUT, "model_*.glb")) if "_opt" not in f)
print("models to optimize:", len(srcs), flush=True)
force = "--force" in sys.argv
for src in srcs:
    dst = src[:-4] + "_opt.glb"
    if os.path.exists(dst) and os.path.getsize(dst) > 100000 and not force:
        print("skip (exists):", os.path.basename(dst), flush=True)
        continue
    r = subprocess.run([PY, OPT, src, dst, "2048", "90"],
                       capture_output=True, text=True, encoding="utf-8", errors="replace")
    line = (r.stdout or r.stderr).strip().splitlines()
    print(os.path.basename(src), "->", r.returncode, line[-1] if line else "", flush=True)
print("DONE")
