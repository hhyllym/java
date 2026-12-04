# -*- coding: utf-8 -*-
"""Text-to-3D runner: detailed prompt only (API forbids prompt + image together).

Reads auth token from stdin (never argv).
"""
import importlib.util
import json
import os
import sys

SKILL_PY = r"D:\新建文件夹 (15)\WorkBuddy\resources\app.asar.unpacked\resources\plugins\workbuddy-builtin\skills\buddy-multimodal-generation\scripts\buddy-cloud.py"
OUT_DIR = r"D:\workSpace\java\pet-3d-model-v3"

PROMPT = (
    "一只可爱蓬松的布偶猫3D手办，正面坐姿，全身完整可见。雪白蓬松的长毛，脸部淡奶油色。"
    "五官清晰立体、左右严格对称：一双又大又圆的蓝色眼睛，明亮的蓝宝石色，黑色圆形瞳孔，"
    "每只眼睛都有一个白色高光点，眼眶轮廓分明、微微凸出；小巧的粉色倒三角鼻子；"
    "清晰的浅色嘴部线条，嘴角上扬微笑；脸颊两侧伸出多根白色细长胡须。"
    "两只尖三角形耳朵，耳尖深棕色，耳内侧粉色。"
    "脖子上系一条粉色项圈，正面挂一枚金色圆铃铛。"
    "四只白色圆脚掌完整可见，坐姿端正。"
    "脸部是圆润凸出的立体球形，眼睛鼻子嘴巴是独立的、边界清晰的立体部件，表情甜美可爱。"
    "卡通3D渲染风格，柔和光线，高细节，干净的表面。"
    "绝对不要：平面脸、五官模糊不清、脸部塌陷、五官粘在一起、畸形歪斜、多余的肢体。"
)

spec = importlib.util.spec_from_file_location("buddy_cloud", SKILL_PY)
bc = importlib.util.module_from_spec(spec)
sys.modules["buddy_cloud"] = bc
spec.loader.exec_module(bc)

token = sys.stdin.readline().strip()
if not token:
    print(json.dumps({"error": "TOKEN_NOT_CONFIGURED"}))
    sys.exit(1)
bc._ACTIVE_TOKEN = token

os.makedirs(OUT_DIR, exist_ok=True)

body = bc._build_3d_body(
    prompt=PROMPT,
    model="3.1",
    enable_pbr=True,
    face_count=500000,
)
cfg = bc._PROVIDER_MAP["3d"]
endpoint = bc._DEFAULT_ENDPOINT

submit = bc._call_api(endpoint, cfg["provider"], cfg["service"],
                      cfg["version"], cfg["submit_action"], body, token)
job_id = submit.get("JobId")
if not job_id:
    print(json.dumps({"error": "NO_JOB_ID", "raw": submit}, ensure_ascii=False))
    sys.exit(1)
print(f"[INFO] Job submitted: {job_id}", file=sys.stderr)

result = bc._poll_job(endpoint, cfg["provider"], cfg["service"],
                      cfg["version"], cfg["query_action"], job_id, token,
                      poll_interval=5, max_poll_time=600)

with open(os.path.join(OUT_DIR, "3d_job_result.json"), "w", encoding="utf-8") as f:
    json.dump(result, f, ensure_ascii=False, indent=2)

output = bc._format_output(result, job_id=job_id)
bc._safe_print_json(output)
