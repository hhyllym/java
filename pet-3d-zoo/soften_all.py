# -*- coding: utf-8 -*-
"""批量把所有 *_opt.glb 去陶瓷化 -> *_soft.glb（保留原文件）。"""
import os, glob, subprocess, sys

OUT = r"D:\workSpace\java\pet-3d-zoo"
PY = r"C:\Users\Administrator\.workbuddy\binaries\python\envs\default\Scripts\python.exe"
SOFTEN = os.path.join(OUT, "soften_material.py")

srcs = sorted(f for f in glob.glob(os.path.join(OUT, "*_opt.glb")))
print("models to soften:", len(srcs), flush=True)
force = "--force" in sys.argv
for src in srcs:
    dst = src[:-8] + "_soft.glb"  # strip '_opt.glb'
    if os.path.exists(dst) and os.path.getsize(dst) > 100000 and not force:
        print("skip (exists):", os.path.basename(dst), flush=True)
        continue
    r = subprocess.run([PY, SOFTEN, src, dst], capture_output=True, text=True,
                       encoding="utf-8", errors="replace")
    line = (r.stdout or r.stderr).strip().splitlines()
    print(os.path.basename(src), "->", r.returncode, line[-1] if line else "", flush=True)
print("DONE")
