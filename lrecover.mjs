import { chromium } from 'playwright-core';
const b = await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox','--autoplay-policy=no-user-gesture-required']});
const c = await b.newContext({viewport:{width:390,height:844},deviceScaleFactor:2,isMobile:true,hasTouch:true});
const p = await c.newPage();
const toasts=[];
await p.goto('https://binyan.pages.dev/lessons#c/fiqh',{waitUntil:'load'});
await p.waitForTimeout(2000);
await p.evaluate(()=>document.querySelector('a.lrow__link').click());
await p.waitForTimeout(1200);
await p.evaluate(()=>{const b=[...document.querySelectorAll('button')].find(x=>/تشغيل/.test(x.getAttribute('aria-label')||''));b&&b.click();});
await p.waitForTimeout(9000);
const read = () => p.evaluate(()=>{const q=s=>{const e=document.querySelector(s);return e?e.textContent.trim():null};const t=[...document.querySelectorAll('*')].filter(e=>e.children.length===0&&/تعذّر|بنشغّل|بطيء/.test(e.textContent)).map(e=>e.textContent.trim());return {cur:q('#lp-cur'),play:q('#lp-play'),toast:t.slice(0,1)};});
const before = await read();
console.log('before outage', JSON.stringify(before));
// drop network for 6s, then restore
await c.setOffline(true);
await p.waitForTimeout(6000);
await c.setOffline(false);
for (let i=0;i<12;i++){
  await p.waitForTimeout(2000);
  const st = await read();
  console.log('t+'+(i+1)*2+'s', JSON.stringify(st));
  if (st.cur !== before.cur && st.play === '❚❚') { console.log('RESUMED'); break; }
}
await p.screenshot({path:'/workspace/final/les-recover.png'});
await b.close();
