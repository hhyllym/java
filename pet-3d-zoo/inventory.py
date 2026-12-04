# -*- coding: utf-8 -*-
import os, glob, json
d = r"D:\workSpace\java\pet-3d-zoo"
rs = sorted(glob.glob(os.path.join(d, "result_*.json")))
print("result files:", len(rs))
for f in rs:
    x = json.load(open(f, encoding="utf-8"))
    print(" ", os.path.basename(f), "status=", x.get("Status"),
          "credit=", x.get("ResultCreditConsumed"),
          "files=", len(x.get("ResultFile3Ds", [])))
print("--- existing GLBs in prior dirs ---")
root = r"D:\workSpace\java"
for base in ["pet-3d-model", "pet-3d-model-v2", "pet-3d-model-v3", "pet-3d-zoo"]:
    p = os.path.join(root, base)
    gs = [f for f in os.listdir(p) if f.endswith(".glb")]
    print(base, len(gs), [g for g in gs if "opt" in g or "optimized" in g][:4])
