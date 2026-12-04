"""生成一个低面数代理网格，专供毛发壳层使用（纯几何，不需要 UV/贴图）。
底层仍用原始高模显示贴图，毛发层只负责长出白色绒毛轮廓。"""
import trimesh, numpy as np, fast_simplification as fs, sys, os
from trimesh.transformations import rotation_matrix

SRC = r'D:\workSpace\java\pet-3d-zoo\model_02_ragdoll_cat.glb'
DST = r'D:\workSpace\java\pet-3d-zoo\fur_proxy.glb'
TARGET = int(sys.argv[1]) if len(sys.argv) > 1 else 30000

sc = trimesh.load(SRC)
geo = list(sc.geometry.values())[0]
p = np.asarray(geo.vertices, dtype=np.float64)
f = np.asarray(geo.faces, dtype=np.int64)
print('orig', p.shape, f.shape)

p2, f2 = fs.simplify(p, f, target_count=TARGET)
print('simplified', p2.shape, f2.shape)

mat = trimesh.visual.material.SimpleMaterial(
    baseColorFactor=np.array([255, 250, 245, 255], dtype=np.uint8)
)
vis = trimesh.visual.TextureVisuals(material=mat)
mesh = trimesh.Trimesh(vertices=p2, faces=f2, visual=vis, process=False)
out = trimesh.Scene()
# 原始 GLB 节点带 [0.707,0,0,0.707]（绕 X 轴 90°），代理保持一致朝向
M = rotation_matrix(np.pi/2, [1, 0, 0])
out.add_geometry(mesh, node_name='fur_proxy', transform=M)
out.export(DST)
print('exported', DST, round(os.path.getsize(DST)/1048576, 2), 'MB')
