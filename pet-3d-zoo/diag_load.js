const { chromium } = require('playwright-core');
const path = require('path');
const EXEC = 'C:\\Users\\18017\\AppData\\Local\\Google\\Chrome\\Application\\chrome.exe';
const url = process.argv[2];
(async () => {
  const browser = await chromium.launch({ executablePath: EXEC, headless: true });
  const page = await browser.newPage({ viewport: { width: 900, height: 650 } });
  const logs=[];
  page.on('console', m => logs.push('['+m.type()+'] '+m.text()));
  page.on('pageerror', e => logs.push('[PAGEERROR] '+e.message));
  page.on('response', r => { if(r.status()>=400) logs.push('[HTTP '+r.status()+'] '+r.url()); });
  page.on('requestfailed', r => logs.push('[REQFAIL] '+r.url()+' '+(r.failure()&&r.failure().errorText)));
  await page.goto(url, { waitUntil: 'networkidle', timeout: 60000 }).catch(e=>logs.push('[GOTO] '+e.message));
  await page.waitForTimeout(5000);
  const info = await page.evaluate(()=>({
    loading: document.getElementById('loading') ? document.getElementById('loading').textContent : 'NO_EL',
    display: document.getElementById('loading') ? document.getElementById('loading').style.display : '?',
    stat: document.getElementById('stat') ? document.getElementById('stat').textContent : 'NO_EL',
    canvas: !!document.querySelector('canvas')
  }));
  console.log('URL:', url);
  console.log('STATE:', JSON.stringify(info));
  console.log('LOGS:\n'+(logs.join('\n')||'none'));
  await browser.close();
})().catch(e=>{console.error('FATAL',e);process.exit(1);});
