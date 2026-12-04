/**
 * 多宠物 UI 端到端验证
 * 用真实 Chrome 打开 /pet，注入登录态，验证：切换条出现、切换宠物、放归、领养入口
 */
const { chromium } = require('playwright-core');
const path = require('path');

const EXEC = 'C:\\Users\\18017\\AppData\\Local\\Google\\Chrome\\Application\\chrome.exe';
const BASE = process.argv[2] || 'http://127.0.0.1:5180';
const OUT = path.join(__dirname, '..', 'shots_multipet');

(async () => {
  const fs = require('fs');
  if (!fs.existsSync(OUT)) fs.mkdirSync(OUT, { recursive: true });

  const browser = await chromium.launch({ executablePath: EXEC, headless: true });
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 }, deviceScaleFactor: 1 });
  const page = await ctx.newPage();

  const errors = [];
  page.on('pageerror', e => errors.push('pageerror: ' + e.message));
  page.on('console', m => { if (m.type() === 'error') errors.push('console: ' + m.text()); });

  // 注入登录态（用户7，3只宠物）
  await page.addInitScript(() => {
    localStorage.setItem('mlp_session', JSON.stringify({
      id: 7, name: 'aaa', token: 'test', remember: true
    }));
  });

  let pass = 0, fail = 0;
  async function check(name, fn) {
    try { await fn(); console.log('  PASS  ' + name); pass++; }
    catch (e) { console.log('  FAIL  ' + name + ' -> ' + e.message); fail++; }
  }

  await page.goto(BASE + '/pet', { waitUntil: 'domcontentloaded' });
  await page.waitForTimeout(2500); // 等 API + 3D 加载

  await check('切换条出现且显示 3 只', async () => {
    const label = await page.$eval('.ps-label', e => e.textContent);
    if (!/3/.test(label)) throw new Error('label=' + label);
    const chips = await page.$$('.ps-chip');
    if (chips.length !== 3) throw new Error('chips=' + chips.length);
  });

  await check('当前选中第一只（最新领养的柴犬）', async () => {
    const on = await page.$eval('.ps-chip.on > span:not(.pet-sprite)', e => e.textContent);
    if (on !== '柴柴') throw new Error('on=' + on);
    const name = await page.$eval('.pet-name b', e => e.textContent);
    if (name !== '柴柴') throw new Error('pet name=' + name);
  });

  await check('点第二只切换成功', async () => {
    const chips = await page.$$('.ps-chip');
    await chips[1].click();
    await page.waitForTimeout(400);
    const on = await page.$eval('.ps-chip.on > span:not(.pet-sprite)', e => e.textContent);
    if (on !== '短腿') throw new Error('on=' + on);
    const name = await page.$eval('.pet-name b', e => e.textContent);
    if (name !== '短腿') throw new Error('pet name=' + name);
  });

  await check('放归按钮存在（多只时）', async () => {
    const btn = await page.$('.pet-actions button.release');
    if (!btn) throw new Error('无放归按钮');
  });

  await page.screenshot({ path: path.join(OUT, 'multipet_3.png'), fullPage: true });

  // 放归当前（短腿），dialog 自动确认
  page.once('dialog', d => d.accept());
  await check('放归后剩 2 只', async () => {
    await page.click('.pet-actions button.release');
    await page.waitForTimeout(1200);
    const label = await page.$eval('.ps-label', e => e.textContent);
    if (!/2/.test(label)) throw new Error('label after release=' + label);
    const chips = await page.$$('.ps-chip');
    if (chips.length !== 2) throw new Error('chips after=' + chips.length);
  });

  console.log('\n截图: ' + path.join(OUT, 'multipet_3.png'));
  console.log('结果: ' + pass + ' PASS / ' + fail + ' FAIL');
  console.log('页面错误: ' + (errors.length ? errors.slice(0, 8).join(' | ') : '无'));

  await browser.close();
  process.exit(fail ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
