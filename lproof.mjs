import { chromium } from 'playwright-core';
const b = await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox','--autoplay-policy=no-user-gesture-required']});
const c = await b.newContext({viewport:{width:390,height:844},deviceScaleFactor:2,isMobile:true,hasTouch:true});
const p = await c.newPage();
const seen=[];
await p.route('**/workers.dev/**', r=>{ seen.push('BLOCKED '+r.request().url().slice(0,60)); r.abort(); });
p.on('request', r=>{ const u=r.url(); if(/drive\.usercontent/.test(u)) seen.push('DRIVE '+u.slice(0,70)); });
await p.goto('https://binyan.pages.dev/lessons#l/fiqh/1',{waitUntil:'load'});
await p.waitForTimeout(2000);
await p.evaluate(()=>{ const b=[...document.querySelectorAll('button')].find(x=>/تشغيل/.test(x.getAttribute('aria-label')||'')); b&&b.click(); });
for (let i=0;i<8;i++){
  await p.waitForTimeout(2000);
  const st=await p.evaluate(()=>{ const q=s=>{const e=document.querySelector(s);return e?e.textContent.trim():null}; return {cur:q('#lp-cur'),play:q('#lp-play')}; });
  console.log((i+1)*2+'s', JSON.stringify(st));
  if (st.cur && st.cur!=='٠:٠٠' && st.play==='❚❚') { console.log('PLAYING with worker blocked'); break; }
}
console.log('SEEN', JSON.stringify(seen.slice(0,6),null,1));
await p.screenshot({path:'/workspace/final/les-drive.png'});
await b.close();
