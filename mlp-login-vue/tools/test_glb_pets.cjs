/**
 * 真实 GLB 模型接入宠物页 - 浏览器端到端验证
 * 逐只切换 8 只（rabbit=程序化, 其余 7 只=AI 生成 GLB），
 * 检查 canvas 可见、未回退 2D 立绘、GLB 200、画面非空白、切回缓存复用、无报错。
 */
const { chromium } = require('playwright-core');
const path = require('path');
const fs = require('fs');

const EXEC = 'C:\\Users\\18017\\AppData\\Local\\Google\\Chrome\\Application\\chrome.exe';
const BASE = process.argv[2] || 'http://localhost:5180';
const OUT = path.join(__dirname, '..', 'shots_glb');

(async () => {
  if (!fs.existsSync(OUT)) fs.mkdirSync(OUT, { recursive: true });

  const browser = await chromium.launch({ executablePath: EXEC, headless: true });
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 }, deviceScaleFactor: 1 });
  const page = await ctx.newPage();

  const errors = [];
  const glbReqs = {};
  page.on('pageerror', e => errors.push('pageerror: ' + e.message));
  page.on('console', m => { if (m.type() === 'error') errors.push('console: ' + m.text()); });
  page.on('response', r => {
    const u = r.url();
    if (u.includes('/models/') && u.endsWith('.glb')) {
      const f = u.split('/').pop();
      glbReqs[f] = (glbReqs[f] || 0) + 1;
      if (r.status() !== 200) errors.push('GLB ' + f + ' HTTP ' + r.status());
    }
  });

  await page.addInitScript(() => {
    localStorage.setItem('mlp_session', JSON.stringify({ id: 7, name: 'aaa', token: 'test', remember: true }));
  });

  let pass = 0, fail = 0;
  async function check(name, fn) {
    try { await fn(); console.log('  PASS  ' + name); pass++; }
    catch (e) { console.log('  FAIL  ' + name + ' -> ' + e.message); fail++; }
  }

  await page.goto(BASE + '/pet', { waitUntil: 'domcontentloaded' });
  await page.waitForTimeout(2500);

  // /list 按 id 倒序，切换条顺序与此一致
  const kinds = ['rabbit', 'bird', 'shiba', 'corgi', 'fox', 'dog', 'ragdoll', 'cat'];
  const glbFile = { bird: 'bird.glb', shiba: 'shiba.glb', corgi: 'corgi.glb', fox: 'fox.glb', dog: 'dog.glb', ragdoll: 'ragdoll.glb', cat: 'cat.glb' };

  await check('切换条显示 8 只', async () => {
    const chips = await page.$$('.ps-chip');
    if (chips.length !== 8) throw new Error('chips=' + chips.length);
  });

  async function assertRender(kind, waitMs) {
    await page.waitForTimeout(waitMs);
    const cv = await page.$('.pet3d-canvas');
    if (!cv) throw new Error('无 canvas');
    const vis = await page.$eval('.pet3d-canvas', e => {
      const s = getComputedStyle(e);
      return !!(e.offsetWidth && e.offsetHeight) && s.display !== 'none' && s.visibility !== 'hidden';
    });
    if (!vis) throw new Error('canvas 被隐藏（回退了）');
    const sprite = await page.$('.pet3d .pet-sprite');
    if (sprite) throw new Error('回退到了 2D 立绘 PetSprite');
    const buf = await cv.screenshot();
    if (buf.length < 3000) throw new Error('画面疑似空白 png=' + buf.length);
    fs.writeFileSync(path.join(OUT, kind + '.png'), buf);
    console.log('         画面 png ' + buf.length + ' bytes');
  }

  for (let i = 0; i < kinds.length; i++) {
    const kind = kinds[i];
    await check('切到 ' + kind + ' 后 3D 正常渲染', async () => {
      const chips = await page.$$('.ps-chip');
      await chips[i].click();
      await assertRender(kind, i === 0 ? 1500 : 7500);
      if (glbFile[kind] && !glbReqs[glbFile[kind]]) throw new Error('未请求 ' + glbFile[kind]);
    });
  }

  // 整页截图（当前为 cat）
  await page.screenshot({ path: path.join(OUT, 'pet_page_glb.png'), fullPage: true });

  const before = { ...glbReqs };
  await check('切回 ragdoll：缓存复用（不再重复下载 GLB）', async () => {
    const chips = await page.$$('.ps-chip');
    await chips[6].click();               // ragdoll
    await assertRender('ragdoll_again', 2500);
    if (glbReqs['ragdoll.glb'] !== before['ragdoll.glb']) throw new Error('重复下载 ragdoll.glb');
  });

  await check('再切回 rabbit（GLB→程序化跨渲染器）', async () => {
    const chips = await page.$$('.ps-chip');
    await chips[0].click();
    await assertRender('rabbit_again', 1500);
  });

  await check('最后切回 cat（程序化→GLB 跨渲染器）', async () => {
    const chips = await page.$$('.ps-chip');
    await chips[7].click();
    await assertRender('cat_again', 2500);
  });

  console.log('\nGLB 请求次数:', JSON.stringify(glbReqs));
  console.log('截图目录: ' + OUT);
  console.log('结果: ' + pass + ' PASS / ' + fail + ' FAIL');
  console.log('页面错误: ' + (errors.length ? errors.slice(0, 10).join(' | ') : '无'));

  await browser.close();
  process.exit(fail || errors.length ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
