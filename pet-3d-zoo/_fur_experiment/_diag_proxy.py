# -*- coding: utf-8 -*-
import json, struct, os
D = r"D:\workSpace\java\pet-3d-zoo"

def inspect(name):
    p = os.path.join(D, name)
    raw = open(p, "rb").read()
    jl, _ = struct.unpack_from("<II", raw, 12)
    j = json.loads(raw[20:20 + jl])
    nodes = j.get("nodes", [])
    rots = [(n.get("name", "?"), n.get("rotation"), n.get("translation"), n.get("scale")) for n in nodes]
    print("====", name, os.path.getsize(p) // 1024, "KB")
    for r in rots[:4]:
        print("  node", r)
    print("  meshes", len(j.get("meshes", [])), "accessors", len(j.get("accessors", [])))

for n in ["fur_proxy.glb", "furproxy_02_ragdoll_cat.glb",
          "model_02_ragdoll_cat.glb", "model_02_ragdoll_cat_soft.glb"]:
    inspect(n)
