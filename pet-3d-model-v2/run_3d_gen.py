# -*- coding: utf-8 -*-
"""Image-to-3D runner: reuses the platform's buddy-cloud.py implementation.

Reads the auth token from stdin (never from argv) and the reference image from
disk, so the base64 payload never hits OS command-line length limits.
"""
import base64
import importlib.util
import json
import os
import sys

SKILL_PY = r"D:\新建文件夹 (15)\WorkBuddy\resources\app.asar.unpacked\resources\plugins\workbuddy-builtin\skills\buddy-multimodal-generation\scripts\buddy-cloud.py"
REF_IMAGE = r"D:\workSpace\java\pet-3d-model-v2\01_reference_front.png"
OUT_DIR = r"D:\workSpace\java\pet-3d-model-v2"

spec = importlib.util.spec_from_file_location("buddy_cloud", SKILL_PY)
bc = importlib.util.module_from_spec(spec)
sys.modules["buddy_cloud"] = bc
spec.loader.exec_module(bc)

token = sys.stdin.readline().strip()
if not token:
    print(json.dumps({"error": "TOKEN_NOT_CONFIGURED"}))
    sys.exit(1)
bc._ACTIVE_TOKEN = token

with open(REF_IMAGE, "rb") as f:
    b64 = base64.b64encode(f.read()).decode("ascii")
print(f"[INFO] reference image base64 length: {len(b64)}", file=sys.stderr)

body = bc._build_3d_body(
    prompt="",
    model="3.1",
    image_base64=b64,
    enable_pbr=True,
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
