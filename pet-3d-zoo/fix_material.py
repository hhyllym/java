# -*- coding: utf-8 -*-
"""Set metallicFactor=0, roughnessFactor=1 and drop metallicRoughnessTexture
on every optimized GLB so models render matte (not gold metal)."""
import os, glob, json, struct

OUT = r"D:\workSpace\java\pet-3d-zoo"

def fix(path):
    raw = bytearray(open(path, "rb").read())
    magic, ver, total = struct.unpack_from("<III", raw, 0)
    assert magic == 0x46546C67, "not a GLB"
    json_len, json_type = struct.unpack_from("<II", raw, 12)
    assert json_type == 0x4E4F534A
    j = json.loads(bytes(raw[20:20 + json_len]))
    changed = False
    for m in j.get("materials", []):
        p = m.setdefault("pbrMetallicRoughness", {})
        if p.get("metallicFactor") != 0 or p.get("roughnessFactor") != 1:
            p["metallicFactor"] = 0.0
            p["roughnessFactor"] = 1.0
            changed = True
        if "metallicRoughnessTexture" in p:
            del p["metallicRoughnessTexture"]
            changed = True
    if not changed:
        print("  already matte:", os.path.basename(path)); return
    new_json = json.dumps(j, separators=(",", ":"), ensure_ascii=False).encode("utf-8")
    pad = (-len(new_json)) % 4
    new_json += b" " * pad
    bin_start = 20 + json_len
    bin_chunk = bytes(raw[bin_start:])
    body = new_json + bin_chunk
    out = bytearray()
    out += struct.pack("<III", 0x46546C67, 2, 12 + 8 + len(body))
    out += struct.pack("<II", len(new_json), 0x4E4F534A) + new_json
    out += bin_chunk
    open(path, "wb").write(out)
    print("  fixed:", os.path.basename(path))

for f in sorted(glob.glob(os.path.join(OUT, "model_*_opt.glb"))):
    fix(f)
print("DONE")
