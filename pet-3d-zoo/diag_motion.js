const { chromium } = require('playwright-core');
const EXEC = 'C:\\Users\\18017\\AppData\\Local\\Google\\Chrome\\Application\\chrome.exe';
const URL = 'http://127.0.0.1:8904/index.html';
(async () => {
  const browser = await chromium.launch({ executablePath: EXEC, headless: true,
    args:['--use-gl=angle','--use-angle=swiftshader','--enable-webgl','--ignore-gpu-blocklist'] });
  const page = await browser.newPage({ viewport:{width:1440,height:1000} });
  const errs=[];
  page.on('pageerror',e=>errs.push('PAGEERROR '+e.message));
  page.on('console',m=>{if(m.type()==='error') errs.push('CONSOLE '+m.text());});
  await page.goto(URL,{waitUntil:'networkidle',timeout:120000});
  await page.waitForTimeout(2500);

  const snap = async () => page.evaluate(()=>{
    const idle=document.getElementById('petIdle'), rig=document.getElementById('petRig'), mv=document.getElementById('mv');
    const cs=getComputedStyle(idle);
    return {
      idleAnim: cs.animationName, idleDur: cs.animationDuration, idlePlay: cs.animationPlayState,
      idleTransform: cs.transform,
      rigClass: rig.className, rigTransform: getComputedStyle(rig).transform,
      mvSrc: mv.getAttribute('src'), autoBtn: document.getElementById('btnAuto').textContent,
      mood: document.getElementById('mood').textContent,
      reduced: matchMedia('(prefers-reduced-motion: reduce)').matches
    };
  });
  const a=await snap();
  await page.waitForTimeout(900);
  const b=await snap();
  console.log('SNAP A:',JSON.stringify(a,null,1));
  console.log('SNAP B:',JSON.stringify(b,null,1));
  console.log('IDLE TRANSFORM CHANGED:', a.idleTransform!==b.idleTransform);
  console.log('ERRORS:', errs.length?errs.join('\n'):'none');
  await browser.close();
})().catch(e=>{console.error('FATAL',e);process.exit(1);});
