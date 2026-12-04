const { chromium } = require('playwright-core');
const path = require('path');
const EXEC = 'C:\\Users\\18017\\AppData\\Local\\Google\\Chrome\\Application\\chrome.exe';
const URL = 'http://127.0.0.1:8904/index.html';
const OUT = path.join(__dirname, 'shots');
(async () => {
  const b = await chromium.launch({ executablePath: EXEC, headless: true });
  for (const [label, src] of [
    ['optimized', './model_02_ragdoll_cat_opt.glb'],
    ['original', './model_02_ragdoll_cat.glb'],
  ]) {
    const p = await b.newPage({ viewport: { width: 900, height: 700 } });
    await p.goto(URL, { waitUntil: 'networkidle' });
    await p.evaluate(s => {
      const mv = document.getElementById('mv');
      mv.removeAttribute('auto-rotate');
      mv.setAttribute('camera-orbit', '0deg 78deg 105%');
      mv.setAttribute('src', s);
    }, src);
    await p.waitForTimeout(7000);
    await p.locator('.viewer-box').screenshot({ path: path.join(OUT, 'cmp_' + label + '.png') });
    console.log('shot', label);
    await p.close();
  }
  await b.close();
})();
