const { chromium } = require('playwright-core');
const path = require('path');
const EXEC = 'C:\\Users\\18017\\AppData\\Local\\Google\\Chrome\\Application\\chrome.exe';
const url = process.argv[2] || 'http://127.0.0.1:8904/fur_standalone.html';
(async () => {
  const browser = await chromium.launch({ executablePath: EXEC, headless: true,
    args: ['--use-gl=angle','--use-angle=swiftshader','--enable-webgl','--ignore-gpu-blocklist'] });
  const page = await browser.newPage({ viewport: { width: 1100, height: 780 } });
  const errs=[];
  page.on('console', m => { if(m.type()==='error') errs.push('[console.error] '+m.text()); });
  page.on('pageerror', e => errs.push('[PAGEERROR] '+e.message));
  await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 120000 });
  await page.waitForFunction(()=>document.getElementById('loading') && document.getElementById('loading').style.display==='none', {timeout:120000}).catch(()=>{});
  await page.waitForTimeout(3000);
  const info = await page.evaluate(()=>({
    loadingDisplay: document.getElementById('loading').style.display,
    stat: document.getElementById('stat').textContent,
    canvas: !!document.querySelector('canvas')
  }));
  console.log('STATE:', JSON.stringify(info));
  console.log('ERRORS:', errs.length ? errs.join('\n') : 'none');
  await page.screenshot({ path: path.join('shots','soft_on.png'), timeout:60000, animations:'disabled' });
  await browser.close();
})().catch(e=>{console.error('FATAL',e);process.exit(1);});
