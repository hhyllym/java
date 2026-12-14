# -*- coding: utf-8 -*-
import re
p = r"D:\workSpace\java\pet-3d-zoo\fur_zoo.html"
s = open(p, encoding="utf-8").read()
new = {
    "01_tabby_cat": (.013, 20), "02_ragdoll_cat": (.015, 22), "03_samoyed": (.016, 22),
    "04_red_fox": (.013, 20), "05_corgi": (.009, 18), "06_shiba": (.010, 18),
    "07_cockatiel": (.006, 14), "08_budgie": (.005, 13), "09_penguin": (.005, 12),
    "10_gosling": (.010, 18), "11_lop_rabbit": (.013, 21), "12_hamster": (.008, 17),
}
for k, (ln, ly) in new.items():
    pat = re.compile(r'(k:"' + re.escape(k) + r'".*?len:)([\d.]+)(, den:[\d.]+, layers:)(\d+)')
    s, n = pat.subn(lambda m: m.group(1) + str(ln) + m.group(3) + str(ly), s)
    print(k, "ok" if n else "MISS")
s = s.replace("vFurPos.z*0.85,vFurPos.y)*78.0", "vFurPos.z*0.85,vFurPos.y)*110.0")
open(p, "w", encoding="utf-8").write(s)
print("done")
