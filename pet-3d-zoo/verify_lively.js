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
  await page.waitForTimeout(600);

  // 1) 待机三层动画叠加
  const idle = await page.$eval('#petIdle', e => {
    const s=getComputedStyle(e); return {name:s.animationName, dur:s.animationDuration};
  });
  console.log('IDLE_LAYERS:', idle.name, '|', idle.dur);

  // 2) 微动作随机触发：自动玩耍开着，采样 12s 看 fidget class 出现过哪些
  const seen=new Set();
  for(let i=0;i<48;i++){
    await page.waitForTimeout(250);
    const c=await page.$eval('#petFidget', e=>e.className);
    if(c) seen.add(c);
  }
  console.log('FIDGETS_SEEN:', [...seen].join(',') || '(none)');

  // 3) 各动作关键帧 scale 跨度（挤压拉伸幅度）：读动画定义
  const squish = await page.evaluate(()=>{
    const out={};
    for(const sheet of document.styleSheets){
      let rules; try{rules=sheet.cssRules}catch(e){continue}
      for(const r of rules){
        if(r.type===CSSRule.KEYFRAMES_RULE && /^act/.test(r.name)){
          let scales=[];
          for(const kf of r.cssRules){
            const m=(kf.style.transform||'').match(/scale\(([^)]+)\)/);
            if(m) scales.push(m[1].trim());
          }
          out[r.name]=scales.join(' / ');
        }
      }
    }
    return out;
  });
  console.log('SQUASH_STRETCH:');
  for(const k in squish) console.log('  '+k+': '+squish[k]);

  // 4) 待机 transform 三帧都不同（多频叠加不锁相）
  await page.evaluate(()=>{ autoPlay=false; resetAct(); });
  await page.waitForTimeout(150);
  const ts=[];
  for(let i=0;i<3;i++){ ts.push(await page.$eval('#petIdle',e=>getComputedStyle(e).transform)); await page.waitForTimeout(380); }
  console.log('IDLE_3FRAMES_DISTINCT:', new Set(ts).size===3, '|', ts.join(' || '));

  console.log('ERRORS:', errs.length?errs.join('\n'):'none');
  await browser.close();
})().catch(e=>{console.error('FATAL',e);process.exit(1);});
