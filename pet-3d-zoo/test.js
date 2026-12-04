const { chromium } = require('playwright-core');
const path = require('path');

const EXEC = 'C:\\Users\\18017\\AppData\\Local\\Google\\Chrome\\Application\\chrome.exe';
const URL = process.argv[2] || 'http://127.0.0.1:8904/index.html';
const OUT = process.argv[3] || path.join(__dirname, 'shots');

(async () => {
  const browser = await chromium.launch({ executablePath: EXEC, headless: true });
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 1000 }, deviceScaleFactor: 1 });
  const page = await ctx.newPage();

  const errors = [];
  page.on('pageerror', e => errors.push('PAGEERROR: ' + e.message));
  page.on('console', m => { if (m.type() === 'error') errors.push('CONSOLE: ' + m.text()); });
  page.on('requestfailed', r => errors.push('REQFAIL: ' + r.url()));
  page.on('response', r => {
    if (r.status() >= 400) errors.push('HTTP' + r.status() + ': ' + r.url() + ' | type=' + r.request().resourceType());
  });

  await page.goto(URL, { waitUntil: 'networkidle' });
  await page.evaluate(() => { localStorage.clear(); });
  await page.reload({ waitUntil: 'networkidle' });
  // 关掉自动玩耍，保证后续动画断言不被随机动作干扰
  await page.click('#btnAuto');
  await page.waitForTimeout(150);

  const results = [];
  const check = async (label, fn) => {
    try { const r = await fn(); results.push('PASS  ' + label + (r ? ' — ' + r : '')); }
    catch (e) { results.push('FAIL  ' + label + ' — ' + e.message); }
  };
  const txt = sel => page.textContent(sel);
  const num = async sel => Number((await txt(sel)).trim());

  await check('初始状态 0 只 / 2000 积分', async () => {
    const c = await num('#coins'), p = await txt('#petCount');
    if (c !== 2000) throw new Error('积分 ' + c);
    if (!p.includes('0')) throw new Error('宠物数 ' + p);
    return c + ' 积分 / ' + p.trim();
  });

  await check('15 张卡片 + 每卡领养按钮', async () => {
    const n = await page.$$eval('.card', e => e.length);
    const b = await page.$$eval('.card .adopt-btn', e => e.length);
    if (n !== 15 || b !== 15) throw new Error('卡片 ' + n + ' / 按钮 ' + b);
    return n + ' 卡片, ' + b + ' 按钮';
  });

  await check('按钮无默认 outset 边框', async () => {
    const st = await page.$eval('.card .adopt-btn', e => getComputedStyle(e).borderTopStyle);
    if (st === 'outset') throw new Error('出现 outset 黑框');
    return 'borderTopStyle=' + st;
  });

  await check('领养 1 只 → 1 只 / 1800 积分', async () => {
    await page.click('.card[data-k="02_ragdoll_cat"] .adopt-btn');
    await page.waitForTimeout(200);
    const c = await num('#coins'), p = (await txt('#petCount')).trim();
    const chips = await page.$$eval('.pet-chip', e => e.length);
    if (c !== 1800 || p !== '1 只' || chips !== 1) throw new Error(`积分${c} 只数${p} chips${chips}`);
    return `${p} / ${c} 积分 / ${chips} chip`;
  });

  await check('继续领养 → 可同时养多只', async () => {
    await page.click('.card[data-k="05_corgi"] .adopt-btn');
    await page.click('.card[data-k="01_tabby_cat"] .adopt-btn');
    await page.waitForTimeout(250);
    const c = await num('#coins'), p = (await txt('#petCount')).trim();
    const chips = await page.$$eval('.pet-chip .pn', e => e.map(x => x.textContent));
    if (c !== 1400 || p !== '3 只') throw new Error(`积分${c} 只数${p}`);
    if (chips.join(',') !== '布偶猫,柯基犬,狸花猫') throw new Error('顺序/名字: ' + chips.join(','));
    return p + ' / ' + c + ' 积分 / ' + chips.join('·');
  });

  await check('已领养卡片标记与按钮文案', async () => {
    const owned = await page.$$eval('.card.owned', e => e.length);
    const label = await txt('.card[data-k="02_ragdoll_cat"] .adopt-btn');
    if (owned !== 3) throw new Error('owned 卡片 ' + owned);
    if (!label.includes('放归')) throw new Error('按钮 ' + label);
    return owned + ' 张标记 / 按钮「' + label.trim() + '」';
  });

  await check('点我的宠物 chip 切换当前展示', async () => {
    await page.click('.pet-chip:nth-child(2)');
    await page.waitForTimeout(250);
    const n = await txt('#iName'), num2 = await txt('#bNum');
    if (n.trim() !== '柯基犬') throw new Error('切到 ' + n);
    return n.trim() + ' / ' + num2.trim();
  });

  await check('info 区领养按钮联动', async () => {
    const l = await txt('#btnAdopt');
    if (!l.includes('放归')) throw new Error('未显示放归: ' + l);
    return l.trim();
  });

  await check('放归 → 2 只 / 1600 积分', async () => {
    await page.click('.card[data-k="01_tabby_cat"] .adopt-btn');
    await page.waitForTimeout(200);
    const c = await num('#coins'), p = (await txt('#petCount')).trim();
    if (c !== 1600 || p !== '2 只') throw new Error(`积分${c} 只数${p}`);
    return p + ' / ' + c + ' 积分';
  });

  await check('刷新后持久化', async () => {
    await page.reload({ waitUntil: 'networkidle' });
    const c = await num('#coins'), p = (await txt('#petCount')).trim();
    const chips = await page.$$eval('.pet-chip', e => e.length);
    if (c !== 1600 || p !== '2 只' || chips !== 2) throw new Error(`积分${c} 只数${p} chips${chips}`);
    return p + ' / ' + c + ' 积分 / ' + chips + ' chip';
  });

  await check('大类筛选（犬科 4 只）', async () => {
    await page.click('#filter button:nth-child(3)');
    await page.waitForTimeout(200);
    const n = await page.$$eval('.card', e => e.length);
    await page.click('#filter button:nth-child(1)');
    if (n !== 4) throw new Error('犬科卡片 ' + n);
    return n + ' 张';
  });

  await check('重复领养不重复扣费', async () => {
    await page.evaluate(() => adopt('05_corgi'));
    await page.waitForTimeout(150);
    const c = await num('#coins');
    if (c !== 1600) throw new Error('积分变成 ' + c);
    return '仍为 ' + c + ' 积分';
  });

  await check('积分不足时拦截', async () => {
    await page.evaluate(() => { ST.coins = 100; saveState(); renderMyPets(); });
    await page.evaluate(() => adopt('03_samoyed'));
    await page.waitForTimeout(150);
    const p = (await txt('#petCount')).trim();
    if (p !== '2 只') throw new Error('竟然领养成功: ' + p);
    await page.evaluate(() => { ST.coins = 1600; saveState(); renderMyPets(); });
    return '积分 100 时未放行';
  });

  await check('清空（含 confirm）', async () => {
    page.once('dialog', d => d.accept());
    await page.click('#btnClear');
    await page.waitForTimeout(250);
    const c = await num('#coins'), p = (await txt('#petCount')).trim();
    const chips = await page.$$eval('.pet-chip', e => e.length);
    if (c !== 2000 || p !== '0 只' || chips !== 0) throw new Error(`积分${c} 只数${p} chips${chips}`);
    return p + ' / ' + c + ' 积分（全额退还）';
  });

  await check('清空后 info 区按钮同步回领养', async () => {
    const l = await txt('#btnAdopt');
    if (!l.includes('领养') || l.includes('放归')) throw new Error('按钮仍为 ' + l);
    return l.trim();
  });

  /* ===== 「宠物会动」专项 ===== */
  // 中途 reload 过，动画引擎已重新初始化；归一化自动玩耍为「关」，并复位掉加载时的自动招呼动作
  if (await page.evaluate(() => autoPlay)) await page.click('#btnAuto');
  await page.evaluate(() => resetAct());
  await page.waitForTimeout(100);

  await check('待机动画常驻且 transform 实时变化', async () => {
    const a = await page.$eval('#petIdle', e => {
      const s = getComputedStyle(e); return s.animationName + '|' + s.animationIterationCount;
    });
    if (!a.includes('idleBreathe') || !a.includes('infinite')) throw new Error('待机动画 ' + a);
    const t1 = await page.$eval('#petIdle', e => getComputedStyle(e).transform);
    await page.waitForTimeout(420);
    const t2 = await page.$eval('#petIdle', e => getComputedStyle(e).transform);
    if (t1 === t2) throw new Error('transform 未变化，宠物没在动: ' + t1);
    return 'animationName=' + a + ' / transform 两次采样不同';
  });

  await check('动作栏 6 动作 + 2 开关', async () => {
    const a = await page.$$eval('#actbar button[data-act]', e => e.map(x => x.dataset.act));
    const sw = await page.$$eval('#actbar button.sw', e => e.length);
    if (a.length !== 6 || sw !== 2) throw new Error('动作 ' + a.length + ' / 开关 ' + sw);
    return a.join(',') + ' + ' + sw + ' 开关';
  });

  await check('点蹦一蹦 → 动作层播放且心情更新', async () => {
    await page.click('#actbar button[data-act="bounce"]');
    await page.waitForTimeout(120);
    const cls = await page.$eval('#petRig', e => e.className);
    const anim = await page.$eval('#petRig', e => getComputedStyle(e).animationName);
    const md = (await txt('#mood')).trim();
    const rot = await page.$eval('#mv', e => e.hasAttribute('auto-rotate'));
    if (cls !== 'a-bounce' || anim !== 'actBounce') throw new Error('class=' + cls + ' anim=' + anim);
    if (md !== '蹦一蹦！') throw new Error('心情 ' + md);
    if (rot) throw new Error('动作期间相机仍在旋转');
    const t1 = await page.$eval('#petRig', e => getComputedStyle(e).transform);
    await page.waitForTimeout(200);
    const t2 = await page.$eval('#petRig', e => getComputedStyle(e).transform);
    if (t1 === t2) throw new Error('动作 transform 未变化');
    return 'a-bounce / ' + md + ' / 暂停相机旋转 / transform 实时变化';
  });

  await check('动作结束自动复位', async () => {
    await page.waitForTimeout(1100);
    const cls = await page.$eval('#petRig', e => e.className);
    const md = (await txt('#mood')).trim();
    const rot = await page.$eval('#mv', e => e.hasAttribute('auto-rotate'));
    if (cls !== '' || md !== '✨ 悠闲打盹中' || !rot) throw new Error('复位失败 class=' + cls + ' mood=' + md + ' rot=' + rot);
    return 'class 清空 / 心情回待机 / 相机旋转恢复';
  });

  await check('其余动作均可触发', async () => {
    const acts = ['shake', 'nod', 'wave', 'spin'];
    const got = [];
    for (const a of acts) {
      await page.evaluate(n => play(n), a);
      await page.waitForTimeout(80);
      got.push(await page.$eval('#petRig', e => e.className));
      await page.evaluate(() => doneAct());
      await page.waitForTimeout(60);
    }
    if (got.join(',') !== acts.map(a => 'a-' + a).join(',')) throw new Error(got.join(','));
    return got.join(' ');
  });

  await check('随机动作落在合法动作集', async () => {
    await page.click('#actbar button[data-act="random"]');
    await page.waitForTimeout(80);
    const cls = await page.$eval('#petRig', e => e.className);
    if (!/^a-(bounce|shake|nod|wave|spin)$/.test(cls)) throw new Error('随机结果 ' + cls);
    await page.evaluate(() => doneAct());
    return cls;
  });

  await check('自动玩耍开关切换', async () => {
    const b = await txt('#btnAuto');
    if (!b.includes('关')) throw new Error('初始 ' + b);
    await page.click('#btnAuto');
    const b2 = await txt('#btnAuto');
    const scheduled = await page.evaluate(() => autoPlay && autoTimer !== null);
    await page.click('#btnAuto');
    const b3 = await txt('#btnAuto');
    if (!b2.includes('开') || !scheduled || !b3.includes('关')) throw new Error(`${b} -> ${b2} -> ${b3} scheduled=${scheduled}`);
    return '关 → 开(已排程) → 关';
  });

  await check('音效开关切换', async () => {
    const a = await txt('#btnSound');
    await page.click('#btnSound');
    const b = await txt('#btnSound');
    const on = await page.evaluate(() => soundOn);
    await page.click('#btnSound');
    if (!a.includes('关') || !b.includes('开') || !on) throw new Error(`${a} -> ${b} soundOn=${on}`);
    return '关 → 开 → 关';
  });

  await check('暂停旋转后动作不擅自恢复相机', async () => {
    await page.click('#btnRotate');           // 关闭相机旋转
    await page.evaluate(() => play('nod'));
    await page.waitForTimeout(80);
    await page.evaluate(() => doneAct());
    const rot = await page.$eval('#mv', e => e.hasAttribute('auto-rotate'));
    const label = await txt('#btnRotate');
    await page.click('#btnRotate');           // 恢复用户原设置
    if (rot || !label.includes('开始旋转')) throw new Error('rot=' + rot + ' label=' + label);
    return '尊重用户旋转设置';
  });

  await page.screenshot({ path: path.join(OUT, 'zoo_desktop.png'), fullPage: true });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.waitForTimeout(400);
  await page.screenshot({ path: path.join(OUT, 'zoo_mobile.png'), fullPage: true });

  await browser.close();
  console.log('\n===== 交互测试 =====');
  results.forEach(r => console.log('  ' + r));
  const failed = results.filter(r => r.startsWith('FAIL')).length;
  console.log('\n===== 控制台 / HTTP 错误 =====');
  console.log(errors.length ? errors.map(e => '  ' + e).join('\n') : '  无');
  console.log('\n结果: ' + (results.length - failed) + '/' + results.length + ' 通过, ' + errors.length + ' 个错误');
  process.exit(failed || errors.length ? 1 : 0);
})();
