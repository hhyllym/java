"""把 fur demo 打包成完全自包含的单文件 HTML：
- esbuild 把 three + GLTFLoader + 逻辑打包成一个 IIFE
- 两个 GLB 转 base64 data URI 内嵌
这样预览面板（单文件映射）和 file:// 双击都能加载。"""
import subprocess, base64, os

D = r'D:\workSpace\java\pet-3d-zoo'
NODE = r'C:\Users\18017\.workbuddy\binaries\node\versions\22.22.2-3\node.exe'
ESBUILD_JS = r'C:\Users\18017\.workbuddy\binaries\node\workspace\node_modules\esbuild\bin\esbuild'

# 1) esbuild bundle，把 'three' 别名指向本地 three.module.js
bundle = subprocess.run([
    NODE, ESBUILD_JS,
    os.path.join(D, 'fur_entry.js'),
    '--bundle', '--format=iife', '--minify',
    '--alias:three=' + os.path.join(D, 'three.module.js'),
    '--outfile=' + os.path.join(D, '_fur_bundle.js'),
    '--log-level=warning',
], capture_output=True, text=True, encoding='utf-8', errors='replace')
print('ESBUILD EXIT', bundle.returncode)
if bundle.stdout.strip(): print('  out:', bundle.stdout.strip()[:500])
if bundle.stderr.strip(): print('  err:', bundle.stderr.strip()[:1000])
assert bundle.returncode == 0, 'esbuild failed'
js = open(os.path.join(D, '_fur_bundle.js'), encoding='utf-8').read()
print('bundle size', round(len(js)/1024/1024, 2), 'MB')

# 2) GLB -> 纯 base64（用 loader.parse 解析，绕开预览面板 CSP 对 data: fetch 的拦截）
def to_b64(path):
    raw = open(path, 'rb').read()
    return base64.b64encode(raw).decode('ascii')

base_b64 = to_b64(os.path.join(D, 'model_02_ragdoll_cat_opt.glb'))
proxy_b64 = to_b64(os.path.join(D, 'fur_proxy.glb'))
print('base b64', round(len(base_b64)/1024/1024, 2), 'MB', 'proxy b64', round(len(proxy_b64)/1024, 1), 'KB')

# 3) HTML 模板（内联 CSS + 内联打包 JS + 内嵌数据）
html = '''<!DOCTYPE html>
<html lang="zh">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>毛绒渲染 · 毛发壳层</title>
<link rel="icon" href="data:,">
<style>
*{box-sizing:border-box}
body{margin:0;font-family:"Microsoft YaHei",sans-serif;overflow:hidden;background:#2a1b33}
#stage{position:fixed;inset:0}
.hud{position:fixed;left:18px;top:18px;color:#fff;z-index:5;text-shadow:0 2px 8px rgba(0,0,0,.5);pointer-events:none}
.hud h1{margin:0 0 6px;font-size:18px}
.hud p{margin:2px 0;font-size:12px;opacity:.85}
.panel{position:fixed;right:18px;top:18px;z-index:5;background:rgba(30,18,38,.72);backdrop-filter:blur(8px);
border:1px solid rgba(255,255,255,.15);border-radius:14px;padding:14px 16px;color:#fff;width:210px}
.panel label{display:block;font-size:12px;margin:9px 0 3px;opacity:.9}
.panel input[type=range]{width:100%}
.panel .val{float:right;opacity:.7;font-size:11px}
.panel button{width:100%;margin-top:10px;padding:8px;border:0;border-radius:9px;cursor:pointer;background:#e9a7c6;color:#3a1f2e;font-weight:bold;font-size:12px}
.panel button.alt{background:rgba(255,255,255,.12);color:#fff;margin-top:6px}
#loading{position:fixed;inset:0;display:flex;align-items:center;justify-content:center;color:#fff;font-size:14px;z-index:9;pointer-events:none}
</style>
</head>
<body>
<div id="stage"></div>
<div class="hud">
  <h1>🐾 柔软绒毛 · 布偶猫</h1>
  <p>细密 · 重力垂坠 · 微风摆动 · 单文件离线可用</p>
  <p id="stat">加载中…</p>
</div>
<div class="panel">
  <div style="font-size:13px;font-weight:bold;margin-bottom:6px">绒毛参数</div>
  <label>绒毛长度 <span class="val" id="vLen">0.015</span></label>
  <input type="range" id="len" min="0" max="0.05" step="0.001" value="0.015">
  <label>绒毛层数 <span class="val" id="vLayer">22</span></label>
  <input type="range" id="layer" min="0" max="30" step="1" value="22">
  <label>蓬松度 <span class="val" id="vDen">0.40</span></label>
  <input type="range" id="den" min="0.05" max="0.9" step="0.01" value="0.40">
  <button id="rebuild">重建毛发</button>
  <button id="toggle" class="alt">关闭毛发（对比）</button>
</div>
<div id="loading">模型加载中…</div>
<script>window.__BASE_B64__="__BASE__";window.__PROXY_B64__="__PROXY__";window.createImageBitmap=undefined;</script>
<script>__BUNDLE__</script>
</body>
</html>
'''
html = html.replace('__BASE__', base_b64).replace('__PROXY__', proxy_b64).replace('__BUNDLE__', js)
out = os.path.join(D, 'fur_standalone.html')
open(out, 'w', encoding='utf-8').write(html)
print('WROTE', out, round(os.path.getsize(out)/1024/1024, 2), 'MB')
