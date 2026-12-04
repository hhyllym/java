# -*- coding: utf-8 -*-
"""Generate 15 species-specific 3D models via text-to-3D, concurrently.

Each species gets its own detailed Chinese prompt (API forbids prompt+image together).
Token read from stdin. Results saved per-species as JSON.
"""
import importlib.util
import json
import os
import sys
from concurrent.futures import ThreadPoolExecutor, as_completed

SKILL_PY = r"D:\新建文件夹 (15)\WorkBuddy\resources\app.asar.unpacked\resources\plugins\workbuddy-builtin\skills\buddy-multimodal-generation\scripts\buddy-cloud.py"
OUT_DIR = r"D:\workSpace\java\pet-3d-zoo"
os.makedirs(OUT_DIR, exist_ok=True)

COMMON = (
    "五官清晰立体、左右严格对称，眼睛有黑色圆形瞳孔与白色高光点且轮廓分明，"
    "脸是圆润凸出的立体球形，五官是边界清晰的独立部件，表情甜美可爱。"
    "卡通Q版3D手办风格，柔和光影，高细节，干净表面，单一角色无底座无场景。"
    "绝对不要：平面脸、五官模糊、脸部塌陷、五官粘连、畸形歪斜、多余肢体、写实照片质感。"
)

SPECIES = [
    ("01_tabby_cat", "狸花猫", "一只中华田园狸花猫Q版3D手办，正面坐姿全身。灰棕色虎斑条纹遍布头与身体，白色胸口与爪子，橄榄绿色圆眼睛，粉色小鼻子，尖三角立耳，白色胡须，尾巴带环状条纹。", "猫科"),
    ("02_ragdoll_cat", "布偶猫", "一只布偶猫Q版3D手办，正面坐姿全身。雪白蓬松长毛，脸部淡奶油色，深棕色耳尖与粉色内耳，又大又圆的蓝宝石色眼睛，粉色倒三角鼻，白色细长胡须，粉色项圈挂一枚金色圆铃铛，蓬松大尾巴。", "猫科"),
    ("03_samoyed", "萨摩耶", "一只萨摩耶犬Q版3D手办，正面坐姿全身。全身雪白蓬松厚毛像一团云，尖三角立耳带淡粉内耳，黑色圆眼睛与黑色小鼻头，嘴角上扬呈微笑天使表情，蓬松尾巴卷在身侧，四只白色圆脚掌。", "犬科"),
    ("04_red_fox", "赤狐", "一只赤狐Q版3D手办，正面坐姿全身。橙红色蓬松毛皮，白色胸口腹部与下巴，尖尖的口吻配黑色小鼻头，大而尖的立耳内侧深色，琥珀色圆眼睛，一条超大蓬松尾巴带白色尾尖，四只深色小爪。", "犬科"),
    ("05_corgi", "柯基犬", "一只威尔士柯基Q版3D手办，正面站姿全身。橙白双色短毛，白色胸口与口鼻中线，一对超大直立尖耳，棕色圆眼睛，黑色鼻头、微笑嘴，身体长而腿极短，四只白色小短脚，圆润屁股。", "犬科"),
    ("06_shiba", "柴犬", "一只柴犬Q版3D手办，正面坐姿全身。橙黄色短毛配白色脸颊、眉点与胸口，尖三角立耳，深棕色圆眼睛，黑色鼻头，圆脸微微笑带点傲娇，蓬松卷曲的尾巴翘在背后，四只白色小爪。", "犬科"),
    ("07_cockatiel", "玄凤鹦鹉", "一只玄凤鹦鹉Q版3D手办，正面站立全身。淡黄色头部与脸，两颊各有一块圆形橙色腮红，头顶一撮翘起的黄色冠羽呆毛，灰色翅膀与身体，短小的灰白色弯钩喙，黑色圆眼睛，灰蓝色小脚爪，长尾羽。", "鸟类"),
    ("08_budgie", "虎皮鹦鹉", "一只虎皮鹦鹉Q版3D手办，正面站立全身。亮蓝色头胸与黄白色脸部，背部翅膀带黑黄相间波浪条纹，小小的浅色弯钩喙，黑色圆眼睛带白圈，蓝色长尾羽，灰蓝色小脚爪。", "鸟类"),
    ("09_penguin", "小企鹅", "一只小企鹅Q版3D手办，正面站立全身。黑色背部与头部、雪白圆肚皮，橙色短三角形喙与两只橙色扁平脚掌，黑色圆眼睛，两侧短短的黑色翅膀微微张开，圆滚滚身体，走路一摇一摆的可爱姿态。", "鸟类"),
    ("10_gosling", "蒜头鹅", "一只灰色小鹅Q版3D手办，正面站立全身。灰白色蓬松绒毛，圆圆的大头，头顶一撮翘起的灰色呆毛，橙色的扁嘴与橙色小脚掌，黑色圆眼睛，短小的绒毛翅膀，圆滚滚QQ的身体。", "鸟类"),
    ("11_lop_rabbit", "垂耳兔", "一只垂耳兔Q版3D手办，正面坐姿全身。雪白蓬松软毛，一对长长软软垂到脸侧两边的耳朵、耳内侧粉色，深棕色圆眼睛，粉色小鼻子与三瓣嘴，白色胡须，四只白色小圆脚，圆润团子身材，胆小乖巧表情。", "兔科"),
    ("12_hamster", "金丝熊", "一只金丝熊仓鼠Q版3D手办，正面坐姿全身。金黄色与白色相间的蓬松短毛，白白圆圆的脸颊鼓鼓塞满食物，小小的圆立耳，黑色亮圆眼睛，粉色小鼻子，两只小前爪捧着一颗葵花瓜子，圆滚滚身体与小短脚。", "鼠类"),
    ("13_fancy_rat", "花枝鼠", "一只花枝鼠Q版3D手办，正面坐姿全身。白色带棕色斑块的短毛，一对又大又薄的圆立耳带粉色内耳，黑色圆眼睛，粉色尖鼻子与细长白色胡须，细长粉色尾巴，四只粉色小爪，机灵聪明表情。", "鼠类"),
    ("14_red_squirrel", "红松鼠", "一只红松鼠Q版3D手办，正面坐姿全身。红棕色蓬松毛皮配白色肚皮，耳尖带长长簇毛，黑色大圆眼睛，小粉色鼻子，两只前爪抱着一颗棕色松果，身后一条超大蓬松红棕色大尾巴高高翘起，四只小爪。", "鼠类"),
    ("15_brown_bear", "棕熊", "一只棕熊Q版3D手办，正面坐姿全身。暖棕色蓬松短毛，圆圆的小立耳带浅色内耳，深棕色圆眼睛，突出的浅棕色圆口吻配黑色大鼻头，圆滚滚胖身体，四只带浅色爪垫的粗短脚掌，憨厚爱抱抱的表情。", "熊科"),
]

spec = importlib.util.spec_from_file_location("buddy_cloud", SKILL_PY)
bc = importlib.util.module_from_spec(spec)
sys.modules["buddy_cloud"] = bc
spec.loader.exec_module(bc)

token = sys.stdin.readline().strip()
if not token:
    print(json.dumps({"error": "TOKEN_NOT_CONFIGURED"}))
    sys.exit(1)
bc._ACTIVE_TOKEN = token

cfg = bc._PROVIDER_MAP["3d"]
endpoint = bc._DEFAULT_ENDPOINT


def run_one(item):
    key, name, desc, group = item
    prompt = desc + COMMON
    out = {"key": key, "name": name, "group": group}
    try:
        body = bc._build_3d_body(prompt=prompt, model="3.1",
                                 enable_pbr=True, face_count=500000)
        submit = bc._call_api(endpoint, cfg["provider"], cfg["service"],
                              cfg["version"], cfg["submit_action"], body, token)
        job_id = submit.get("JobId")
        if not job_id:
            out["error"] = "NO_JOB_ID"
            out["raw"] = submit
            return out
        out["job_id"] = job_id
        print(f"[SUBMIT] {name} -> {job_id}", file=sys.stderr, flush=True)
        result = bc._poll_job(endpoint, cfg["provider"], cfg["service"],
                              cfg["version"], cfg["query_action"], job_id, token,
                              poll_interval=5, max_poll_time=900)
        with open(os.path.join(OUT_DIR, f"result_{key}.json"), "w", encoding="utf-8") as f:
            json.dump(result, f, ensure_ascii=False, indent=2)
        status = result.get("Status", "")
        out["status"] = status
        out["credit"] = result.get("ResultCreditConsumed")
        print(f"[DONE] {name} status={status}", file=sys.stderr, flush=True)
    except Exception as e:
        out["error"] = f"{type(e).__name__}: {e}"
        print(f"[FAIL] {name}: {out['error']}", file=sys.stderr, flush=True)
    return out


MAX_WORKERS = 5
print(f"[INFO] launching {len(SPECIES)} jobs with {MAX_WORKERS} workers", file=sys.stderr, flush=True)
results = []
with ThreadPoolExecutor(max_workers=MAX_WORKERS) as ex:
    futs = {ex.submit(run_one, it): it for it in SPECIES}
    for fut in as_completed(futs):
        r = fut.result()
        results.append(r)
        print(f"[PROGRESS] {len(results)}/{len(SPECIES)} {r['name']} "
              f"{r.get('status') or r.get('error')}", file=sys.stderr, flush=True)

results.sort(key=lambda x: x["key"])
with open(os.path.join(OUT_DIR, "all_results.json"), "w", encoding="utf-8") as f:
    json.dump(results, f, ensure_ascii=False, indent=2)
ok = sum(1 for r in results if r.get("status") == "DONE")
print(json.dumps({"total": len(results), "done": ok,
                  "failed": [r["name"] for r in results if r.get("status") != "DONE"]},
                 ensure_ascii=False))
