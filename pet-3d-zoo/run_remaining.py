# -*- coding: utf-8 -*-
"""Resume generation of the remaining species.

Constraints learned from the platform (hy-3d dimension):
  - concurrent slot limit = 2  -> use 2 workers, not 5
  - daily submit limit = 5 / day -> if 429 'daily submit limit', stop and rerun next day
  - prompt and ImageBase64/ImageUrl cannot coexist -> text-only prompts

Skips species whose result_<key>.json already has Status=DONE.
Token read from stdin:  echo -n "<token>" | python run_remaining.py
"""
import importlib.util
import json
import os
import sys
import time
from concurrent.futures import ThreadPoolExecutor, as_completed

SKILL_PY = r"D:\新建文件夹 (15)\WorkBuddy\resources\app.asar.unpacked\resources\plugins\workbuddy-builtin\skills\buddy-multimodal-generation\scripts\buddy-cloud.py"
OUT_DIR = r"D:\workSpace\java\pet-3d-zoo"
os.makedirs(OUT_DIR, exist_ok=True)

# reuse the species table from run_zoo.py via AST (without executing generation)
import ast
src = open(os.path.join(OUT_DIR, "run_zoo.py"), encoding="utf-8").read()
tree = ast.parse(src)
COMMON = None
SPECIES = None
for node in tree.body:
    if isinstance(node, ast.Assign):
        for t in node.targets:
            if isinstance(t, ast.Name) and t.id == "COMMON":
                COMMON = ast.literal_eval(node.value)
            if isinstance(t, ast.Name) and t.id == "SPECIES":
                SPECIES = ast.literal_eval(node.value)
assert COMMON and SPECIES and len(SPECIES) == 15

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

def is_done(key):
    p = os.path.join(OUT_DIR, f"result_{key}.json")
    if not os.path.exists(p):
        return False
    try:
        return json.load(open(p, encoding="utf-8")).get("Status") == "DONE"
    except Exception:
        return False

todo = [it for it in SPECIES if not is_done(it[0])]
print(f"[INFO] done={15-len(todo)} remaining={len(todo)}: {[x[1] for x in todo]}",
      file=sys.stderr, flush=True)
if not todo:
    print(json.dumps({"remaining": 0, "message": "all 15 done"}))
    sys.exit(0)

daily_limit_hit = {"flag": False}

def run_one(item):
    if daily_limit_hit["flag"]:
        return {"key": item[0], "name": item[1], "error": "SKIPPED_DAILY_LIMIT"}
    key, name, desc, group = item
    out = {"key": key, "name": name, "group": group}
    prompt = desc + COMMON
    try:
        body = bc._build_3d_body(prompt=prompt, model="3.1",
                                 enable_pbr=True, face_count=500000)
        submit = bc._call_api(endpoint, cfg["provider"], cfg["service"],
                              cfg["version"], cfg["submit_action"], body, token)
        if "error" in submit:
            msg = str(submit.get("message", ""))
            out["error"] = msg
            if "daily submit limit" in msg or "daily limit" in msg:
                daily_limit_hit["flag"] = True
            return out
        job_id = submit.get("JobId")
        if not job_id:
            out["error"] = "NO_JOB_ID"; return out
        out["job_id"] = job_id
        print(f"[SUBMIT] {name} -> {job_id}", file=sys.stderr, flush=True)
        result = bc._poll_job(endpoint, cfg["provider"], cfg["service"],
                              cfg["version"], cfg["query_action"], job_id, token,
                              poll_interval=6, max_poll_time=900)
        with open(os.path.join(OUT_DIR, f"result_{key}.json"), "w", encoding="utf-8") as f:
            json.dump(result, f, ensure_ascii=False, indent=2)
        out["status"] = result.get("Status", "")
        print(f"[DONE] {name} status={out['status']}", file=sys.stderr, flush=True)
    except Exception as e:
        out["error"] = f"{type(e).__name__}: {e}"
    return out

results = []
with ThreadPoolExecutor(max_workers=2) as ex:
    futs = [ex.submit(run_one, it) for it in todo]
    for fut in as_completed(futs):
        r = fut.result(); results.append(r)
        print(f"[PROGRESS] {len(results)}/{len(todo)} {r['name']} "
              f"{r.get('status') or r.get('error')}", file=sys.stderr, flush=True)

ok = sum(1 for r in results if r.get("status") == "DONE")
print(json.dumps({"attempted": len(results), "done": ok,
                  "daily_limit_hit": daily_limit_hit["flag"],
                  "still_remaining": [x[1] for x in todo if not is_done(x[0])]},
                 ensure_ascii=False))
