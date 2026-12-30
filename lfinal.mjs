import { chromium } from 'playwright-core';
const b = await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox','--autoplay-policy=no-user-gesture-required']});
const c = await b.newContext({viewport:{width:390,height:844},deviceScaleFactor:2,isMobile:true,hasTouch:true});
const p = await c.newPage();
const hits=[];
p.on('request', r=>{ const u=r.url(); if(/drive\.usercontent|workers\.dev\/lesson/.test(u)) hits.push(u.slice(0,55)); });
for (const t of ['#l/fiqh/1','#l/fiqh/2','#l/aqeeda/1']) {
  hits.length=0;
  await p.goto('https://binyan.pages.dev/lessons'+t+'?fresh='+Date.now(),{waitUntil:'load'});
  await p.waitForTimeout(2000);
  await p.evaluate(async()=>{ try{const rs=await navigator.serviceWorker.getRegistrations(); for(const r of rs) await r.unregister(); const ks=await caches.keys(); for(const k of ks) await caches.delete(k);}catch(e){} });
  await p.evaluate(()=>{ const b=[...document.querySelectorAll('button')].find(x=>/تشغيل/.test(x.getAttribute('aria-label')||'')); b&&b.click(); });
  let ok=false, last=null;
  for (let i=0;i<8;i++){
    await p.waitForTimeout(1500);
    last = await p.evaluate(()=>{ const q=s=>{const e=document.querySelector(s);return e?e.textContent.trim():null}; const toasts=[...document.querySelectorAll('*')].filter(e=>e.children.length===0&&/تعذّر/.test(e.textContent)).map(e=>e.textContent.trim()); return {cur:q('#lp-cur'),play:q('#lp-play'),toast:toasts.slice(0,1)}; });
    if (last.cur && last.cur!=='٠:٠٠' && last.play==='❚❚') { ok=true; break; }
  }
  console.log(t, ok?'PLAYING':'NOT PLAYING', JSON.stringify(last), 'req', JSON.stringify(hits.slice(0,2)));
  if (t==='#l/aqeeda/1') await p.screenshot({path:'/workspace/final/lesson-playing.png'});
}
await b.close();
