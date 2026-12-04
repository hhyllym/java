# -*- coding: utf-8 -*-
"""Generate the standard model-viewer page and a pastel showcase page for the GLB."""
import os
import re
import sys

OUT = r"D:\workSpace\java\pet-3d-model"
glb = sys.argv[1]
display = sys.argv[2] if len(sys.argv) > 2 else glb
m = re.search(r"(\d{8}_\d{6})", glb)
ts = m.group(1) if m else "model"

standard = """<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>3D Model Viewer</title>
  <script type="module" src="https://unpkg.com/@google/model-viewer/dist/model-viewer.min.js"></script>
  <style>
    body { margin: 0; overflow: hidden; background: #f0f0f0; }
    model-viewer { width: 100vw; height: 100vh; }
  </style>
</head>
<body>
  <model-viewer src="__GLB__"
    camera-controls auto-rotate shadow-intensity="1">
  </model-viewer>
</body>
</html>
""".replace("__GLB__", display)

with open(os.path.join(OUT, f"generated_model_{ts}_viewer.html"), "w", encoding="utf-8") as f:
    f.write(standard)

showcase = """<!DOCTYPE html>
<html lang="zh-CN">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>萨摩耶 · 3D 宠物展示</title>
<script type="module" src="https://unpkg.com/@google/model-viewer/dist/model-viewer.min.js"></script>
<style>
  * { box-sizing: border-box; }
  html, body { height: 100%; margin: 0; }
  body {
    font-family: -apple-system, "Segoe UI", "Microsoft YaHei", sans-serif;
    color: #5b4a5e;
    background: linear-gradient(160deg, #f7ecfb 0%, #fdf1f3 45%, #fff6e8 100%);
    overflow: hidden;
  }
  .glow {
    position: fixed; border-radius: 50%; filter: blur(60px); opacity: .55; pointer-events: none;
  }
  .g1 { width: 340px; height: 340px; background: #ffd9e8; top: -90px; left: -80px; }
  .g2 { width: 300px; height: 300px; background: #dcd6ff; bottom: -110px; right: -70px; }
  .g3 { width: 220px; height: 220px; background: #ffe9c9; bottom: 12%; left: 6%; opacity: .4; }
  .stage {
    position: relative; height: 100%; display: flex; align-items: center; justify-content: center;
  }
  model-viewer {
    width: 100%; height: 100%; --poster-color: transparent;
    background: transparent;
  }
  .card {
    position: absolute; top: 22px; left: 50%; transform: translateX(-50%);
    background: rgba(255,255,255,.72); backdrop-filter: blur(10px);
    border: 1px solid rgba(255,255,255,.9); border-radius: 18px;
    padding: 10px 22px; text-align: center;
    box-shadow: 0 8px 28px rgba(180,140,180,.18);
  }
  .card h1 { margin: 0; font-size: 17px; font-weight: 600; letter-spacing: .5px; }
  .card p { margin: 3px 0 0; font-size: 11px; color: #a08fa5; letter-spacing: 1px; }
  .controls {
    position: absolute; bottom: 26px; left: 50%; transform: translateX(-50%);
    display: flex; gap: 10px; align-items: center;
    background: rgba(255,255,255,.72); backdrop-filter: blur(10px);
    border: 1px solid rgba(255,255,255,.9); border-radius: 30px; padding: 8px 14px;
    box-shadow: 0 8px 28px rgba(180,140,180,.18);
  }
  button {
    border: none; background: #f6e6f2; color: #7b5c7d; border-radius: 20px;
    padding: 7px 16px; font-size: 12px; cursor: pointer; transition: .2s;
    font-family: inherit;
  }
  button:hover { background: #efd3ea; transform: translateY(-1px); }
  .hint { font-size: 11px; color: #a897ab; white-space: nowrap; }
  .tag {
    position: absolute; right: 24px; top: 24px; font-size: 11px; color: #b5a4bb;
    background: rgba(255,255,255,.55); padding: 6px 12px; border-radius: 14px;
  }
</style>
</head>
<body>
<div class="glow g1"></div><div class="glow g2"></div><div class="glow g3"></div>
<div class="stage">
  <model-viewer id="mv" src="__GLB__"
    camera-controls auto-rotate auto-rotate-delay="0" rotation-per-second="18deg"
    shadow-intensity="0.7" shadow-softness="1"
    camera-orbit="0deg 78deg 105%" min-camera-orbit="auto auto 60%" max-camera-orbit="auto auto 200%"
    interaction-prompt="none" exposure="1.05">
  </model-viewer>
  <div class="card">
    <h1>萨摩耶 · 3D 宠物模型</h1>
    <p>SAM · PLUSH 3D MODEL</p>
  </div>
  <div class="tag">奶油白 / 粉内耳 / 闭眼吐舌</div>
  <div class="controls">
    <button id="spin">暂停旋转</button>
    <button id="reset">重置视角</button>
    <span class="hint">拖拽旋转 · 滚轮缩放</span>
  </div>
</div>
<script>
  const mv = document.getElementById('mv');
  const spin = document.getElementById('spin');
  spin.onclick = () => {
    const on = mv.hasAttribute('auto-rotate');
    if (on) { mv.removeAttribute('auto-rotate'); spin.textContent = '开始旋转'; }
    else { mv.setAttribute('auto-rotate',''); spin.textContent = '暂停旋转'; }
  };
  document.getElementById('reset').onclick = () => {
    mv.cameraOrbit = '0deg 78deg 105%'; mv.cameraTarget = 'auto auto auto';
  };
</script>
</body>
</html>
""".replace("__GLB__", display)

with open(os.path.join(OUT, "pet_showcase.html"), "w", encoding="utf-8") as f:
    f.write(showcase)

print("viewer:", f"generated_model_{ts}_viewer.html")
print("showcase: pet_showcase.html")
