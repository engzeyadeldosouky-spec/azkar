import { chromium } from 'playwright-core';
const b = await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox']});
const c = await b.newContext({viewport:{width:390,height:844},deviceScaleFactor:2,isMobile:true,hasTouch:true});
const p = await c.newPage();
const t0 = Date.now();
await p.goto('http://127.0.0.1:8099/lessons#c/fiqh',{waitUntil:'load'});
await p.waitForTimeout(1500);
await p.evaluate(()=>{const a=[...document.querySelectorAll('a.lrow__link')][0];a.click();});
await p.waitForTimeout(1200);
await p.evaluate(()=>{const b=[...document.querySelectorAll('button')].find(x=>/تشغيل/.test(x.getAttribute('aria-label')||''));b&&b.click();});
for (let i=0;i<14;i++) {
  await p.waitForTimeout(1000);
  const st = await p.evaluate(()=>{const btns=[...document.querySelectorAll('button')].map(b=>b.textContent.trim()).filter(t=>/٪|محمّل|تحميل/.test(t));const aud=[...document.querySelectorAll('audio')].map(a=>({t:+a.currentTime.toFixed(1),paused:a.paused,src:(a.currentSrc||'').slice(0,40)}));return {btns,aud,playing:aud.some(a=>!a.paused&&a.t>0)};});
  console.log(i+1+'s', JSON.stringify(st));
  if (st.playing) { console.log('PLAYING after', i+1, 's'); break; }
}
await p.screenshot({path:'/workspace/final/les-fix.png'});
await b.close();
