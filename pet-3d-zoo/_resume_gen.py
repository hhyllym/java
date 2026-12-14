# -*- coding: utf-8 -*-
"""临时驱动：把凭证经 stdin 管道喂给 run_remaining.py，避免在命令行暴露。

用法：把下面 TOKEN 占位符替换为 connect_cloud_service 取得的新凭证后运行。
也可以不写 TOKEN，改为运行时从 stdin 传入：
    echo -n "<token>" | python _resume_gen.py
"""
import subprocess
import sys

PY = r"C:\Users\Administrator\.workbuddy\binaries\python\envs\default\Scripts\python.exe"
D = r"D:\workSpace\java\pet-3d-zoo"

# 优先从 stdin 读取；没传才用文件内占位符（占位符需手动替换）
token = sys.stdin.readline().strip()
if not token:
    print("TOKEN_NOT_CONFIGURED", file=sys.stderr)
    sys.exit(2)

r = subprocess.run([PY, "run_remaining.py"], cwd=D, input=token + "\n", text=True)
print("RESUME_EXIT", r.returncode)
