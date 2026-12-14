@echo off
chcp 65001 >nul
title 继续生成剩余 3 只宠物（花枝鼠 / 红松鼠 / 棕熊）
echo ============================================================
echo   宠物图鉴 · 续做剩余 3 只（每日额度重置后运行）
echo   花枝鼠 / 红松鼠 / 棕熊
echo ============================================================
echo.
echo   [提示] 首次运行需先获取新凭证：
echo     让 WorkBuddy 帮你运行 connect_cloud_service，
echo     把得到的 tempToken 填到本脚本第 15 行的 TOKEN 变量里。
echo.
echo   平台限制：每日提交上限 5 个、并发 2。
echo.

set "PY=C:\Users\Administrator\.workbuddy\binaries\python\envs\default\Scripts\python.exe"
set "TOKEN=在此填入新凭证tempToken"

if "%TOKEN%"=="在此填入新凭证tempToken" (
  echo   [!] 请先填写 TOKEN 再运行。
  pause
  exit /b 1
)

cd /d "D:\workSpace\java\pet-3d-zoo"

echo [1/4] 生成 3 个模型...
echo %TOKEN%| "%PY%" run_remaining.py
if errorlevel 1 goto :fail

echo [2/4] 下载模型 + 卡片图...
"%PY%" download_zoo.py

echo [3/4] 安全优化（保几何/UV/旋转）...
"%PY%" optimize_all.py

echo [4/4] 去陶瓷柔化...
"%PY%" soften_all.py --force

echo.
echo [完成] 现在打开 index.html，READY 需加入 13/14/15 的 key：
echo   "13_fancy_rat", "14_red_squirrel", "15_brown_bear"
echo   （或让 WorkBuddy 帮你自动接入）
pause
exit /b 0

:fail
echo   [!] 生成失败，可能是额度未重置或凭证过期。
pause
exit /b 1
