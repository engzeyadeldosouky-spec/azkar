import { chromium } from 'playwright-core';
const b = await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox','--autoplay-policy=no-user-gesture-required']});
const c = await b.newContext({viewport:{width:390,height:844},deviceScaleFactor:2,isMobile:true,hasTouch:true});
const p = await c.newPage();
await p.addInitScript(()=>{
  window.LESSON_MIRRORS = { 'fiqh-01': ['https://drive.usercontent.google.com/download?id=FAKE&export=download'] };
  const of = window.fetch;
  window.fetch = function(u){ if (String(u).includes('workers.dev/lesson')) { return new Promise(function(){}); } return of.apply(this, arguments); };
});
const reqs=[];
p.on('request', r=>{ const u=r.url(); if(/workers\.dev\/lesson|drive\.usercontent/.test(u)) reqs.push('REQ '+u.slice(0,95)); });
p.on('requestfailed', r=>{ const u=r.url(); if(/workers\.dev\/lesson|drive\.usercontent/.test(u)) reqs.push('FAIL '+u.slice(0,95)); });
await p.goto('https://binyan.pages.dev/lessons#c/fiqh',{waitUntil:'load'});
await p.waitForTimeout(2200);
await p.evaluate(()=>{const a=[...document.querySelectorAll('a.lrow__link')].find(x=>x.getAttribute('href')==='#l/fiqh/1');a.click();});
await p.waitForTimeout(1200);
await p.evaluate(()=>{const b=[...document.querySelectorAll('button')].find(x=>/تشغيل/.test(x.getAttribute('aria-label')||''));b&&b.click();});
for (let i=0;i<10;i++){
  await p.waitForTimeout(2000);
  const st=await p.evaluate(()=>{const q=s=>{const e=document.querySelector(s);return e?e.textContent.trim():null};return {cur:q('#lp-cur'),play:q('#lp-play')};});
  console.log((i+1)*2+'s', JSON.stringify(st));
  if (st.cur && st.cur!=='٠:٠٠' && st.play==='❚❚') { console.log('PLAYING via fallback'); break; }
}
console.log('REQS', JSON.stringify(reqs.slice(0,10),null,1));
await p.screenshot({path:'/workspace/final/les-mirror.png'});
await b.close();
