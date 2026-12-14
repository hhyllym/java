# -*- coding: utf-8 -*-
"""去陶瓷化：降低 GLB 的镜面反射，让模型从亮面陶瓷变成柔和的哑光绒面。

混元 3D 生成的模型材质普遍带 KHR_materials_specular 且 specularColorFactor=[2,2,2]，
镜面反射被放大到 2 倍 → 强烈的陶瓷/塑料高光，看起来"死板"。
本脚本原地复制 GLB，只改 JSON chunk 的材质参数，二进制几何/贴图不动：
  - specularFactor / specularColorFactor 降低 → 高光柔和
  - normalTexture.scale 降低 → 表面凹凸高光减弱，更顺滑
用法: python soften_material.py in.glb out.glb [spec] [normalScale]
"""
import sys, os, json, struct

src, dst = sys.argv[1], sys.argv[2]
spec_fac = float(sys.argv[3]) if len(sys.argv) > 3 else 0.5
spec_col = float(sys.argv[4]) if len(sys.argv) > 4 else 0.55
normal_scale = float(sys.argv[5]) if len(sys.argv) > 5 else 0.7

raw = open(src, "rb").read()
magic, ver, total = struct.unpack_from("<III", raw, 0)
assert magic == 0x46546C67, "not a GLB"
jlen, jtype = struct.unpack_from("<II", raw, 12)
assert jtype == 0x4E4F534A
j = json.loads(raw[20:20 + jlen])
bin_start = 20 + jlen
blen, btype = struct.unpack_from("<II", raw, bin_start)
binary = raw[bin_start + 8:bin_start + 8 + blen]

changed = 0
for m in j.get("materials", []):
    ext = m.get("extensions", {}).get("KHR_materials_specular")
    if ext:
        ext["specularFactor"] = spec_fac
        ext["specularColorFactor"] = [spec_col, spec_col, spec_col]
        changed += 1
    else:
        m.setdefault("extensions", {})["KHR_materials_specular"] = {
            "specularFactor": spec_fac,
            "specularColorFactor": [spec_col, spec_col, spec_col],
        }
        changed += 1
    nt = m.get("normalTexture")
    if nt:
        nt["scale"] = normal_scale

eu = j.get("extensionsUsed", [])
if "KHR_materials_specular" not in eu:
    eu.append("KHR_materials_specular")
j["extensionsUsed"] = eu

new_json = json.dumps(j, separators=(",", ":"), ensure_ascii=False).encode("utf-8")
new_json += b" " * ((-len(new_json)) % 4)
out = bytearray()
out += struct.pack("<III", 0x46546C67, 2, 12 + 8 + len(new_json) + 8 + len(binary))
out += struct.pack("<II", len(new_json), 0x4E4F534A) + new_json
out += struct.pack("<II", len(binary), 0x004E4942) + binary
open(dst, "wb").write(out)
print(f"soft {os.path.basename(dst)}: {changed} materials, {len(out)/1048576:.2f} MB")
