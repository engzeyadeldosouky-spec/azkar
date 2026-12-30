import { chromium } from 'playwright-core';
const b = await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox','--autoplay-policy=no-user-gesture-required']});
const c = await b.newContext({viewport:{width:390,height:844},deviceScaleFactor:2,isMobile:true,hasTouch:true});
const p = await c.newPage();
await p.addInitScript(()=>{ const of=window.fetch; window.fetch=function(u){ if(String(u).includes('workers.dev/lesson')){ return new Promise(function(){}); } return of.apply(this,arguments); }; });
await p.goto('https://binyan.pages.dev/lessons#c/fiqh',{waitUntil:'load'});
await p.waitForTimeout(2000);
await p.evaluate(()=>document.querySelector('a.lrow__link').click());
await p.waitForTimeout(1200);
await p.evaluate(()=>{const b=[...document.querySelectorAll('button')].find(x=>/تشغيل/.test(x.getAttribute('aria-label')||''));b&&b.click();});
for (let i=0;i<10;i++){
  await p.waitForTimeout(1000);
  const st=await p.evaluate(()=>{const q=s=>{const e=document.querySelector(s);return e?e.textContent.trim():null};return {cur:q('#lp-cur'),dur:q('#lp-dur'),play:q('#lp-play'),dl:q('#lp-dl')};});
  console.log((i+1)+'s', JSON.stringify(st));
  if (st.cur && st.cur!=='٠:٠٠' && st.cur!=='0:00') { console.log('PLAYING (time moved)'); break; }
}
await p.screenshot({path:'/workspace/final/les-stall2.png'});
await b.close();
