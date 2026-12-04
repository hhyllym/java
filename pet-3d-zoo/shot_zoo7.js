const { chromium } = require('playwright-core');
const path = require('path');
const EXEC = 'C:\\Users\\18017\\AppData\\Local\\Google\\Chrome\\Application\\chrome.exe';
const URL = 'http://127.0.0.1:8904/index.html';
(async () => {
  const browser = await chromium.launch({ executablePath: EXEC, headless: true,
    args: ['--use-gl=angle','--use-angle=swiftshader','--enable-webgl','--ignore-gpu-blocklist'] });
  const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
  const errs=[];
  page.on('console', m => { if(m.type()==='error') errs.push('CONSOLE '+m.text()); });
  page.on('pageerror', e => errs.push('PAGEERROR '+e.message));
  page.on('response', r => { if(r.status()>=400) errs.push('HTTP'+r.status()+' '+r.url()); });
  await page.goto(URL, { waitUntil: 'networkidle', timeout: 120000 });
  await page.waitForTimeout(2000);
  // 依次切到 7 只已生成模型，等待 model-viewer load
  const keys=['01_tabby_cat','02_ragdoll_cat','03_samoyed','04_red_fox','05_corgi','06_shiba','07_cockatiel'];
  for(const k of keys){
    await page.evaluate(kk=>{ const c=document.querySelector('.card[data-k="'+kk+'"]'); if(c) c.click(); }, k);
    await page.waitForTimeout(2600);
    const st = await page.evaluate(()=>({ src: document.getElementById('mv').getAttribute('src'),
      load: document.getElementById('loading').style.opacity,
      name: document.getElementById('iName').textContent }));
    console.log(k, JSON.stringify(st));
  }
  // 回到布偶猫拍一张整体图
  await page.evaluate(()=>{ const c=document.querySelector('.card[data-k="02_ragdoll_cat"]'); if(c) c.click(); });
  await page.waitForTimeout(2000);
  await page.screenshot({ path: path.join('shots','zoo_7species.png'), fullPage: true, timeout:60000, animations:'disabled' });
  console.log('ERRORS:', errs.length ? errs.join('\n') : 'none');
  await browser.close();
})().catch(e=>{console.error('FATAL',e);process.exit(1);});
