const { chromium } = require('playwright-core');
const path = require('path');
const EXEC = 'C:\\Users\\18017\\AppData\\Local\\Google\\Chrome\\Application\\chrome.exe';
(async () => {
  const browser = await chromium.launch({ executablePath: EXEC, headless: true, args:['--use-gl=swiftshader','--enable-webgl','--ignore-gpu-blocklist'] });
  const page = await browser.newPage({ viewport: { width: 1100, height: 780 }, deviceScaleFactor: 1 });
  const errs = [];
  page.on('console', m => { if (m.type()==='error') errs.push('CONSOLE: '+m.text()); });
  page.on('pageerror', e => errs.push('PAGEERROR: '+e.message));
  page.on('requestfailed', r => errs.push('REQFAIL: '+r.url()+' '+ (r.failure()&&r.failure().errorText)));
  await page.goto('http://127.0.0.1:8904/fur_demo.html', { waitUntil: 'networkidle', timeout: 120000 });
  await page.waitForFunction(()=>document.getElementById('loading').style.display==='none', {timeout:60000}).catch(()=>{});
  await page.waitForTimeout(2500);
  const stat = await page.textContent('#stat');
  const loadingHidden = await page.evaluate(()=>document.getElementById('loading').style.display==='none');
  console.log('STAT:', stat);
  console.log('LOADING HIDDEN:', loadingHidden);
  console.log('ERRORS:', errs.length ? errs.join('\n') : 'none');
  await page.screenshot({ path: path.join('shots','fur_on.png'), timeout:60000, animations:'disabled' });
  // toggle fur off for comparison
  await page.click('#toggle');
  await page.waitForTimeout(1200);
  await page.screenshot({ path: path.join('shots','fur_off.png'), timeout:60000, animations:'disabled' });
  await browser.close();
})().catch(e=>{ console.error('FATAL', e); process.exit(1); });
