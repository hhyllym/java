const { chromium } = require('playwright-core');
const path = require('path');
const EXEC = 'C:\\Users\\18017\\AppData\\Local\\Google\\Chrome\\Application\\chrome.exe';
const URL = 'http://127.0.0.1:8904/index.html';
const OUT = path.join(__dirname, 'shots');

(async () => {
  const browser = await chromium.launch({ executablePath: EXEC, headless: true });
  const ctx = await browser.newContext({ viewport: { width: 1000, height: 900 }, deviceScaleFactor: 1 });
  const page = await ctx.newPage();
  await page.goto(URL, { waitUntil: 'networkidle' });

  // 切到柯基
  await page.click('.card[data-k="05_corgi"]');
  await page.waitForTimeout(900);

  // 关掉自动旋转 / 自动玩耍，固定视角
  await page.evaluate(() => {
    if (typeof autoPlay !== 'undefined' && autoPlay) document.getElementById('btnAuto').click();
    if (mv.hasAttribute('auto-rotate')) mv.removeAttribute('auto-rotate');
  });

  const results = [];
  // 尝试把相机转到极端：正底部(phi=170) 和 当前限制上限(phi=102)
  for (const [label, orbit] of [
    ['limit_102', '0deg 102deg 105%'],
    ['try_170', '0deg 170deg 105%'],
    ['try_200', '0deg 200deg 105%'],
  ]) {
    await page.evaluate(o => { document.getElementById('mv').cameraOrbit = o; }, orbit);
    await page.waitForTimeout(600);
    const actual = await page.evaluate(() => {
      const o = document.getElementById('mv').getCameraOrbit();
      return { theta: Math.round(o.theta * 180 / Math.PI), phi: Math.round(o.phi * 180 / Math.PI), r: Math.round(o.radius) };
    });
    results.push(label + ' -> actual phi=' + actual.phi + 'deg');
    await page.locator('.viewer-box').screenshot({ path: path.join(OUT, 'paw_' + label + '.png') });
  }
  await browser.close();
  console.log(results.join('\n'));
})();
