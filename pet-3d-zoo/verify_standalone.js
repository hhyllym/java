const { chromium } = require('playwright-core');
const path = require('path');
const EXEC = 'C:\\Users\\18017\\AppData\\Local\\Google\\Chrome\\Application\\chrome.exe';
const url = process.argv[2];
(async () => {
  const browser = await chromium.launch({ executablePath: EXEC, headless: true });
  const page = await browser.newPage({ viewport: { width: 1100, height: 780 } });
  const logs=[], external=[];
  page.on('console', m => { if(m.type()==='error') logs.push('[console.error] '+m.text()); });
  page.on('pageerror', e => logs.push('[PAGEERROR] '+e.message));
  page.on('request', r => { const u=r.url(); if(!u.startsWith(url) && !u.startsWith('data:') && !u.startsWith('blob:')) external.push(u); });
  page.on('response', r => { if(r.status()>=400) logs.push('[HTTP '+r.status()+'] '+r.url()); });
  await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 120000 });
  await page.waitForFunction(()=>document.getElementById('loading') && document.getElementById('loading').style.display==='none', {timeout:120000}).catch(()=>{});
  await page.waitForTimeout(2500);
  const info = await page.evaluate(()=>({
    loadingDisplay: document.getElementById('loading').style.display,
    stat: document.getElementById('stat').textContent,
    canvas: !!document.querySelector('canvas')
  }));
  console.log('URL:', url);
  console.log('STATE:', JSON.stringify(info));
  console.log('EXTERNAL REQUESTS:', external.length ? external.join('\n') : 'NONE (完全自包含)');
  console.log('ERRORS:', logs.length ? logs.join('\n') : 'none');
  await page.screenshot({ path: path.join('shots','standalone.png'), timeout:60000, animations:'disabled' });
  await browser.close();
})().catch(e=>{console.error('FATAL',e);process.exit(1);});
