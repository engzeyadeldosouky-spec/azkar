import { chromium } from 'playwright-core';
const b = await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox']});
const c = await b.newContext({viewport:{width:390,height:844},deviceScaleFactor:2,isMobile:true,hasTouch:true});
const p = await c.newPage();
await p.addInitScript(()=>{try{localStorage.setItem('bunyan.intro.v1','1')}catch(e){} });
await p.goto('https://binyan.pages.dev/',{waitUntil:'load'});
await p.waitForTimeout(2500);
// dismiss intro if present
await p.evaluate(()=>{const i=document.querySelector('.intro'); if(i){const b=i.querySelector('button,a'); if(b)b.click(); i.remove();}});
await p.waitForTimeout(1200);
const info = await p.evaluate(()=>{const r=document.querySelector('.fvb'); if(!r) return 'none'; const b=r.getBoundingClientRect(); const bar=document.querySelector('.tabbar'); const bb=bar?bar.getBoundingClientRect():null; const el=document.elementFromPoint(Math.round(b.x+b.width/2),Math.round(b.y+b.height/2)); return {box:[Math.round(b.x),Math.round(b.y),Math.round(b.width),Math.round(b.height)], text:r.innerText.replace(/\s+/g,' ').trim(), tabTop:bb?Math.round(bb.top):null, topEl: el?el.className:null};});
console.log('live', JSON.stringify(info));
await p.screenshot({path:'/workspace/final/fv-live-final.png'});
// also confirm lessons still fine
const p2 = await c.newPage();
await p2.goto('https://binyan.pages.dev/lessons#c/fiqh',{waitUntil:'load'});
await p2.waitForTimeout(2000);
await p2.evaluate(()=>document.querySelector('a.lrow__link').click());
await p2.waitForTimeout(1200);
await p2.evaluate(()=>{const b=[...document.querySelectorAll('button')].find(x=>/تشغيل/.test(x.getAttribute('aria-label')||''));b&&b.click();});
await p2.waitForTimeout(6000);
console.log('lessons', JSON.stringify(await p2.evaluate(()=>{const q=s=>{const e=document.querySelector(s);return e?e.textContent.trim():null};return {cur:q('#lp-cur'),play:q('#lp-play'),dl:q('#lp-dl')};})));
await b.close();
