const { chromium } = require('playwright-core');
const EXEC = 'C:\\Users\\18017\\AppData\\Local\\Google\\Chrome\\Application\\chrome.exe';
const URL = 'http://127.0.0.1:8904/index.html';
(async () => {
  // 与 test.js 一致的启动方式，排除 swiftshader 对合成器的影响
  const browser = await chromium.launch({ executablePath: EXEC, headless: true });
  const page = await browser.newPage({ viewport:{width:1440,height:1000} });
  await page.goto(URL,{waitUntil:'networkidle',timeout:120000});
  await page.waitForTimeout(1000);

  const snap = async () => page.evaluate(()=>{
    const idle=document.getElementById('petIdle');
    const anims=idle.getAnimations();
    return {
      count: anims.length,
      currentTime: anims.map(a=>a.currentTime),
      transform: getComputedStyle(idle).transform,
      mvRotate: document.getElementById('mv').getAttribute('auto-rotate')
    };
  });
  const a=await snap();
  await page.waitForTimeout(1200);
  const b=await snap();
  console.log('A',JSON.stringify(a));
  console.log('B',JSON.stringify(b));
  console.log('CLOCK_ADVANCED', JSON.stringify(a.currentTime)!==JSON.stringify(b.currentTime));
  console.log('TRANSFORM_CHANGED', a.transform!==b.transform);
  await browser.close();
})().catch(e=>{console.error('FATAL',e);process.exit(1);});
