# -*- coding: utf-8 -*-
"""Optimize every model_*.glb to 100k faces / 2048 textures, keeping UV+PBR."""
import os, glob, subprocess, sys

OUT = r"D:\workSpace\java\pet-3d-zoo"
PY = r"C:\Users\18017\.workbuddy\binaries\python\envs\default\Scripts\python.exe"
OPT = os.path.join(OUT, "optimize_model.py")

srcs = sorted(f for f in glob.glob(os.path.join(OUT, "model_*.glb")) if "_opt" not in f)
print("models to optimize:", len(srcs), flush=True)
for src in srcs:
    dst = src[:-4] + "_opt.glb"
    if os.path.exists(dst) and os.path.getsize(dst) > 100000:
        print("skip", os.path.basename(dst), flush=True)
        continue
    r = subprocess.run([PY, OPT, src, dst, "100000", "2048"],
                       capture_output=True, text=True, encoding="utf-8", errors="replace")
    line = (r.stdout or r.stderr).strip().splitlines()
    print(os.path.basename(src), "->", r.returncode, line[-1] if line else "", flush=True)
print("DONE")
