# -*- coding: utf-8 -*-
"""分析柯基模型：定位脚垫连通体，找出多出来的那对爪子。"""
import trimesh, numpy as np

f = r"D:\workSpace\java\pet-3d-zoo\model_05_corgi.glb"
sc = trimesh.load(f)
geo = list(sc.geometry.values())[0]

# 读取 GLB 原始节点变换（trimesh scene graph 可能已归一化，直接解析 JSON 更可靠）
import json, struct
raw = open(f, "rb").read()
ln = struct.unpack_from("<I", raw, 12)[0]
j = json.loads(raw[20:20+ln])
print("GLB nodes:", j.get("nodes"))

v = np.asarray(geo.vertices)
faces = np.asarray(geo.faces)
print("verts", len(v), "faces", len(faces))
print("bounds min", np.round(v.min(0), 3), "max", np.round(v.max(0), 3))

# 纯几何做连通体分析
m = trimesh.Trimesh(vertices=v, faces=faces, process=False)
comps = m.split(only_watertight=False)
print("components:", len(comps))

# 按面数排序，输出前 60 大块的位置/尺寸
rows = []
for i, c in enumerate(comps):
    rows.append({
        "i": i, "f": len(c.faces),
        "min": c.bounds[0], "max": c.bounds[1],
        "ctr": c.centroid,
        "ext": c.bounds[1]-c.bounds[0],
    })
rows.sort(key=lambda x: -x["f"])
print("\n=== top 60 components by faces ===")
for r in rows[:60]:
    print("i=%4d f=%6d ctr=%s ext=%s" % (
        r["i"], r["f"], np.round(r["ctr"],3).tolist(), np.round(r["ext"],3).tolist()))

# Y 轴（垂直）分层：假设脚在最低处
print("\n=== vertex distribution along each axis (percentiles) ===")
for ax in range(3):
    print("axis", ax, np.round(np.percentile(v[:,ax],[0,5,10,25,50,75,90,95,100]),3).tolist())
