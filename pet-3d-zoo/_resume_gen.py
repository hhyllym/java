# -*- coding: utf-8 -*-
"""临时驱动：把凭证经 stdin 管道喂给 run_remaining.py，避免在命令行暴露。"""
import subprocess

PY = r"C:\Users\18017\.workbuddy\binaries\python\envs\default\Scripts\python.exe"
D = r"D:\workSpace\java\pet-3d-zoo"
TOKEN = "tk_5ZQhSKuXCBM4KCTgg82UkjdEb3CpwaBS"

r = subprocess.run(
    [PY, "run_remaining.py"],
    cwd=D,
    input=TOKEN + "\n",
    text=True,
)
print("RESUME_EXIT", r.returncode)
