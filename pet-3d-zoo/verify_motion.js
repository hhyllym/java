const { chromium } = require('playwright-core');
const EXEC = 'C:\\Users\\18017\\AppData\\Local\\Google\\Chrome\\Application\\chrome.exe';
const URL = 'http://127.0.0.1:8904/index.html';
(async () => {
  const browser = await chromium.launch({ executablePath: EXEC, headless: true });
  const page = await browser.newPage({ viewport:{width:1440,height:1000} });
  const errs=[];
  page.on('pageerror',e=>errs.push('PAGEERROR '+e.message));
  page.on('console',m=>{if(m.type()==='error') errs.push('CONSOLE '+m.text());});
  await page.goto(URL,{waitUntil:'networkidle',timeout:120000});
  await page.waitForTimeout(700);

  // 1) 加载后自动招呼：等 1.2s 看是否播了动作
  await page.waitForTimeout(700);
  const greet = await page.evaluate(()=>({cls:document.getElementById('petRig').className,
    mood:document.getElementById('mood').textContent}));
  console.log('AUTO_GREET:',JSON.stringify(greet));

  // 2) 自动玩耍开启状态下，等一个动作自然触发（最多 6s）
  let acted=null;
  for(let i=0;i<24;i++){
    await page.waitForTimeout(250);
    const c=await page.evaluate(()=>document.getElementById('petRig').className);
    if(c){ acted=c; break; }
  }
  console.log('AUTO_ACTION_TRIGGERED:', acted||'(none within 6s)');

  // 3) 待机呼吸/摇摆 transform 幅度：关掉自动玩耍，采样两帧比较
  await page.evaluate(()=>{ autoPlay=false; resetAct(); });
  await page.waitForTimeout(200);
  const s1=await page.evaluate(()=>getComputedStyle(document.getElementById('petIdle')).transform);
  await page.waitForTimeout(650);
  const s2=await page.evaluate(()=>getComputedStyle(document.getElementById('petIdle')).transform);
  console.log('IDLE_T1:',s1);
  console.log('IDLE_T2:',s2);
  console.log('IDLE_CHANGED:', s1!==s2);

  console.log('ERRORS:', errs.length?errs.join('\n'):'none');
  await browser.close();
})().catch(e=>{console.error('FATAL',e);process.exit(1);});
