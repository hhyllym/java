# -*- coding: utf-8 -*-
"""Safe optimization: replace texture images only, keep EVERYTHING else intact.

Why: rebuilding a trimesh.Scene drops the original node rotation (generated GLBs
often carry rotation [0.707,0,0,0.707]) -> model lies on its back. And decimation
+ KD-tree UV remapping is WRONG at UV seams (samples the wrong atlas region).
So: never touch geometry, UV, nodes or scene graph. Only swap embedded images with
downscaled JPEGs, then compact-rebuild the BIN chunk (drop orphaned old bytes).

Usage: python optimize_safe.py in.glb out.glb [texture_size] [jpeg_quality]
"""
import sys, os, io, json, struct
from PIL import Image

src, dst = sys.argv[1], sys.argv[2]
tex_size = int(sys.argv[3]) if len(sys.argv) > 3 else 2048
quality = int(sys.argv[4]) if len(sys.argv) > 4 else 90

raw = open(src, "rb").read()
magic, ver, total = struct.unpack_from("<III", raw, 0)
assert magic == 0x46546C67
json_len, json_type = struct.unpack_from("<II", raw, 12)
assert json_type == 0x4E4F534A
j = json.loads(bytes(raw[20:20 + json_len]))
bin_len, bin_type = struct.unpack_from("<II", raw, 20 + json_len)
assert bin_type == 0x004E4942
bin_start = 28 + json_len
old_bin = bytes(raw[bin_start:bin_start + bin_len])

# index of bufferView holding each image
img_bv = {im["bufferView"]: idx for idx, im in enumerate(j.get("images", []))}

# collect each bufferView payload, replacing image ones with downscaled JPEG
blocks = []
for vi, bv in enumerate(j["bufferViews"]):
    off, ln = bv.get("byteOffset", 0), bv["byteLength"]
    data = old_bin[off:off + ln]
    if vi in img_bv:
        try:
            pic = Image.open(io.BytesIO(data)).convert("RGB")
            pic = pic.resize((tex_size, tex_size), Image.LANCZOS)
            buf = io.BytesIO(); pic.save(buf, format="JPEG", quality=quality,
                                         optimize=True, subsampling=0)
            data = buf.getvalue()
            j["images"][img_bv[vi]]["mimeType"] = "image/jpeg"
        except Exception as e:
            print("  keep image", img_bv[vi], "unchanged:", e)
    blocks.append(data)

# compact rebuild: 4-byte align each block, update offsets
new_bin = bytearray()
for vi, data in enumerate(blocks):
    pad = (-len(new_bin)) % 4
    if pad: new_bin.extend(b"\x00" * pad)
    j["bufferViews"][vi]["byteOffset"] = len(new_bin)
    j["bufferViews"][vi]["byteLength"] = len(data)
    new_bin.extend(data)
pad = (-len(new_bin)) % 4
if pad: new_bin.extend(b"\x00" * pad)
for b in j.get("buffers", []):
    b["byteLength"] = len(new_bin)

new_json = json.dumps(j, separators=(",", ":"), ensure_ascii=False).encode("utf-8")
pad = (-len(new_json)) % 4
new_json += b" " * pad
out = bytearray()
out += struct.pack("<III", 0x46546C67, 2, 12 + 8 + len(new_json) + len(new_bin))
out += struct.pack("<II", len(new_json), 0x4E4F534A) + new_json
out += struct.pack("<II", len(new_bin), 0x004E4942) + bytes(new_bin)
open(dst, "wb").write(out)
print(f"Exported {os.path.basename(dst)}: nodes/geometry/UV/rotation intact / "
      f"{len(img_bv)} textures -> {tex_size}px JPEG q{quality} / "
      f"{os.path.getsize(dst)/1048576:.2f} MB")
