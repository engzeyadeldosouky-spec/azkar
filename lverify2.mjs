import { chromium } from 'playwright-core';
const b = await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox','--autoplay-policy=no-user-gesture-required']});
const c = await b.newContext({viewport:{width:390,height:844},deviceScaleFactor:2,isMobile:true,hasTouch:true});
const p = await c.newPage();
const hits=[];
p.on('request', r=>{ const u=r.url(); if(/drive\.usercontent|workers\.dev\/lesson/.test(u)) hits.push(u.slice(0,60)); });
await p.goto('https://binyan.pages.dev/lessons#c/fiqh',{waitUntil:'load'});
await p.waitForTimeout(1500);
await p.evaluate(async()=>{ try{ const rs=await navigator.serviceWorker.getRegistrations(); for(const r of rs) await r.unregister(); const ks=await caches.keys(); for(const k of ks) await caches.delete(k);}catch(e){} });
await p.reload({waitUntil:'load'});
await p.waitForTimeout(1500);
for (const target of ['#l/fiqh/1','#l/aqeeda/1']) {
  hits.length = 0;
  await p.goto('https://binyan.pages.dev/lessons'+target,{waitUntil:'load'});
  await p.waitForTimeout(1800);
  await p.evaluate(()=>{ const b=[...document.querySelectorAll('button')].find(x=>/تشغيل/.test(x.getAttribute('aria-label')||'')); b&&b.click(); });
  await p.waitForTimeout(7000);
  const st = await p.evaluate(()=>{ const q=s=>{const e=document.querySelector(s);return e?e.textContent.trim():null}; const res=performance.getEntriesByType('resource').map(e=>e.name).filter(n=>/drive\.usercontent|workers\.dev\/lesson/.test(n)); return {cur:q('#lp-cur'),play:q('#lp-play'),res:res.map(x=>x.slice(0,60))}; });
  console.log(target, JSON.stringify(st), 'hits', JSON.stringify(hits.slice(0,3)));
}
await p.screenshot({path:'/workspace/final/les-verify.png'});
await b.close();
