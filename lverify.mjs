import { chromium } from 'playwright-core';
const b = await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox','--autoplay-policy=no-user-gesture-required']});
const c = await b.newContext({viewport:{width:390,height:844},deviceScaleFactor:2,isMobile:true,hasTouch:true});
const p = await c.newPage();
await p.addInitScript(()=>{
  window.__srcs = [];
  const d = Object.getOwnPropertyDescriptor(HTMLMediaElement.prototype, 'src');
  Object.defineProperty(HTMLMediaElement.prototype, 'src', {
    get(){ return d.get.call(this); },
    set(v){ window.__srcs.push(String(v)); return d.set.call(this, v); }
  });
});
await p.goto('https://binyan.pages.dev/lessons#c/fiqh',{waitUntil:'load'});
await p.waitForTimeout(1500);
await p.evaluate(async()=>{ try{ const rs=await navigator.serviceWorker.getRegistrations(); for(const r of rs) await r.unregister(); const ks=await caches.keys(); for(const k of ks) await caches.delete(k);}catch(e){} });
await p.reload({waitUntil:'load'});
await p.waitForTimeout(2000);
const out=[];
for (const course of ['fiqh','aqeeda']) {
  await p.goto('https://binyan.pages.dev/lessons#c/'+course,{waitUntil:'load'});
  await p.waitForTimeout(1500);
  const n = await p.evaluate(()=>document.querySelectorAll('a.lrow__link').length);
  for (let i=n;i>=1;i--) {
    await p.goto('https://binyan.pages.dev/lessons#l/'+course+'/'+i,{waitUntil:'load'});
    await p.waitForTimeout(1500);
    await p.evaluate(()=>{ window.__srcs=[]; const b=[...document.querySelectorAll('button')].find(x=>/تشغيل/.test(x.getAttribute('aria-label')||'')); b&&b.click(); });
    await p.waitForTimeout(6000);
    const st = await p.evaluate(()=>{ const q=s=>{const e=document.querySelector(s);return e?e.textContent.trim():null}; const src=(window.__srcs||[]).filter(s=>!s.startsWith('blob:')); return {first: src[0]||null, count: src.length, cur:q('#lp-cur'), play:q('#lp-play')}; });
    const kind = st.first ? (st.first.includes('drive.usercontent') ? 'DRIVE' : st.first.includes('workers.dev') ? 'WORKER' : st.first.slice(0,40)) : 'none';
    out.push(course+'/'+i+' -> '+kind+' | cur='+st.cur+' play='+st.play+' srcs='+st.count);
    console.log(out[out.length-1]);
  }
}
await p.screenshot({path:'/workspace/final/les-verify.png'});
await b.close();
