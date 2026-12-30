import { chromium } from 'playwright-core';
const b = await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox','--autoplay-policy=no-user-gesture-required']});
const c = await b.newContext({viewport:{width:390,height:844},deviceScaleFactor:2,isMobile:true,hasTouch:true});
const p = await c.newPage();
for (const t of ['#l/fiqh/1','#l/fiqh/2','#l/aqeeda/1']) {
  await p.goto('https://binyan.pages.dev/lessons'+t,{waitUntil:'load'});
  await p.waitForTimeout(2500);
  await p.evaluate(()=>{ const b=[...document.querySelectorAll('button')].find(x=>/تشغيل/.test(x.getAttribute('aria-label')||'')); b&&b.click(); });
  let ok=false,last=null;
  for (let i=0;i<7;i++){
    await p.waitForTimeout(1500);
    last=await p.evaluate(()=>{const q=s=>{const e=document.querySelector(s);return e?e.textContent.trim():null};const ts=[...document.querySelectorAll('*')].filter(e=>e.children.length===0&&/تعذّر/.test(e.textContent)).map(e=>e.textContent.trim());return {cur:q('#lp-cur'),play:q('#lp-play'),toast:ts.slice(0,1)};});
    if (last.cur&&last.cur!=='٠:٠٠'&&last.play==='❚❚'){ok=true;break;}
  }
  console.log(t, ok?'PLAYING':'NOT', JSON.stringify(last));
  if (t==='#l/fiqh/2') await p.screenshot({path:'/workspace/final/playing.png'});
}
await b.close();
