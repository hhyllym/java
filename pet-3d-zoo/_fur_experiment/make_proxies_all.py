# -*- coding: utf-8 -*-
"""为所有 *_soft.glb 生成低面数毛发代理网格 furproxy_<key>.glb。

代理只用于毛发壳层（纯几何，不需 UV/贴图），底层仍用 _soft.glb 显示贴图。
所有生成模型节点都带 90° X 轴旋转，代理保持一致朝向。
"""
import os, glob, sys
import trimesh, numpy as np
import fast_simplification as fs
from trimesh.transformations import rotation_matrix

OUT = r"D:\workSpace\java\pet-3d-zoo"
TARGET = int(sys.argv[1]) if len(sys.argv) > 1 else 24000
M = rotation_matrix(np.pi / 2, [1, 0, 0])

srcs = sorted(f for f in glob.glob(os.path.join(OUT, "*_soft.glb")))
print("proxies to build:", len(srcs), "target faces", TARGET, flush=True)
for src in srcs:
    base = os.path.basename(src)[len("model_"):-len("_soft.glb")]
    dst = os.path.join(OUT, f"furproxy_{base}.glb")
    if os.path.exists(dst) and os.path.getsize(dst) > 50000:
        print("skip exists:", os.path.basename(dst), flush=True)
        continue
    try:
        sc = trimesh.load(src)
        geo = list(sc.geometry.values())[0] if isinstance(sc, trimesh.Scene) else sc
        p = np.asarray(geo.vertices, dtype=np.float64)
        f = np.asarray(geo.faces, dtype=np.int64)
        p2, f2 = fs.simplify(p, f, target_count=TARGET)
        mat = trimesh.visual.material.SimpleMaterial(
            baseColorFactor=np.array([255, 250, 245, 255], dtype=np.uint8))
        vis = trimesh.visual.TextureVisuals(material=mat)
        mesh = trimesh.Trimesh(vertices=p2, faces=f2, visual=vis, process=False)
        out = trimesh.Scene()
        out.add_geometry(mesh, node_name="fur_proxy", transform=M)
        out.export(dst)
        print(f"{base}: {len(f)} -> {len(f2)} faces, "
              f"{os.path.getsize(dst)/1048576:.2f} MB", flush=True)
    except Exception as e:
        print(f"FAIL {base}: {type(e).__name__}: {e}", flush=True)
print("DONE")
