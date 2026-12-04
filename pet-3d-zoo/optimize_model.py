# -*- coding: utf-8 -*-
"""Decimate a generated GLB while keeping UVs + PBR textures intact.

trimesh's simplify_quadric_decimation drops the visual layer, so we simplify
the raw arrays with fast_simplification and rebuild TextureVisuals by mapping
each simplified vertex back to the nearest original vertex (KD-tree) to recover
its UV coordinate. Textures are downscaled to a power-of-two budget.

Usage: python optimize_model.py in.glb out.glb [max_faces] [texture_size]
"""
import sys

import numpy as np
import trimesh
import fast_simplification as fs
from scipy.spatial import cKDTree

src = sys.argv[1]
dst = sys.argv[2]
max_faces = int(sys.argv[3]) if len(sys.argv) > 3 else 100000
tex_size = int(sys.argv[4]) if len(sys.argv) > 4 else 2048

scene = trimesh.load(src)
mesh = list(scene.geometry.values())[0] if isinstance(scene, trimesh.Scene) else scene
p = mesh.vertices.view(np.ndarray)
f = mesh.faces.view(np.ndarray)
uv = np.ascontiguousarray(mesh.visual.uv.copy())
mat = mesh.visual.material

for attr in ("baseColorTexture", "metallicRoughnessTexture",
             "normalTexture", "emissiveTexture"):
    img = getattr(mat, attr, None)
    if img is not None:
        setattr(mat, attr, img.resize((tex_size, tex_size)))

p2, f2 = fs.simplify(p, f, target_count=max_faces)
_, idx = cKDTree(p).query(p2)
vis = trimesh.visual.TextureVisuals(
    uv=np.ascontiguousarray(uv[idx], dtype=np.float32), material=mat)
out = trimesh.Scene()
out.add_geometry(trimesh.Trimesh(vertices=p2, faces=f2, visual=vis, process=False),
                 node_name="sam")
out.export(dst)
print(f"Exported {dst}: {len(p2)} verts / {len(f2)} faces / UV + {tex_size}px textures")
