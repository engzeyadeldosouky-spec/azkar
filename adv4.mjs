import { chromium } from 'playwright-core';
const b = await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox']});
const c = await b.newContext({viewport:{width:390,height:844},deviceScaleFactor:2,isMobile:true,hasTouch:true});
await c.addInitScript(()=>{try{localStorage.setItem('bunyan.intro.v1','1')}catch(e){}});
const p = await c.newPage();
for (const sec of ['morning','evening']) {
  await p.goto('http://127.0.0.1:8099/index.html#'+sec,{waitUntil:'load'});
  await p.waitForTimeout(1200);
  const info = await p.evaluate(()=>{const c=[...document.querySelectorAll('#panel .card')];return {cards:c.length, more: !!document.querySelector('.list__more'), first:[...c.slice(0,3)].map(el=>el.querySelector('.card__text').textContent.replace(/\s+/g,' ').slice(0,24)), foot0: c[0].querySelector('.card__foot').innerText.replace(/\s+/g,' ').trim()};});
  console.log(sec, JSON.stringify(info));
}
await p.goto('http://127.0.0.1:8099/index.html#morning',{waitUntil:'load'});
await p.waitForTimeout(1200);
await p.evaluate(()=>document.querySelectorAll('#panel .card')[0].querySelector('.card__hit').click());
await p.waitForTimeout(1400);
console.log('centre', JSON.stringify(await p.evaluate(()=>{const c=document.querySelectorAll('#panel .card')[1];const bar=document.querySelector('.tabbar');const r=c.getBoundingClientRect(),bb=bar.getBoundingClientRect();return {top:Math.round(r.top),bottom:Math.round(r.bottom),barTop:Math.round(bb.top),cards:document.querySelectorAll('#panel .card').length};})));
await p.screenshot({path:'/workspace/final/final-live-local.png'});
await b.close();
