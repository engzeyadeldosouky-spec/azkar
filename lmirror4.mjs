import { chromium } from 'playwright-core';
const b = await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox','--autoplay-policy=no-user-gesture-required']});
const c = await b.newContext({viewport:{width:390,height:844},deviceScaleFactor:2,isMobile:true,hasTouch:true});
const p = await c.newPage();
await p.addInitScript(()=>{
  window.LESSON_MIRRORS = { 'fiqh-01': ['https://drive.usercontent.google.com/download?id=FAKE&export=download'] };
  window.__srcs = [];
  const d = Object.getOwnPropertyDescriptor(HTMLMediaElement.prototype, 'src');
  Object.defineProperty(HTMLMediaElement.prototype, 'src', {
    get: function(){ return d.get.call(this); },
    set: function(v){ window.__srcs.push(String(v).slice(0,90)); return d.set.call(this, v); }
  });
  const of = window.fetch;
  window.fetch = function(u){ if (String(u).includes('workers.dev/lesson')) { return new Promise(function(){}); } return of.apply(this, arguments); };
});
await p.goto('https://binyan.pages.dev/lessons#c/fiqh',{waitUntil:'load'});
await p.waitForTimeout(1500);
await p.evaluate(async()=>{ try{ const rs=await navigator.serviceWorker.getRegistrations(); for (const r of rs){ await r.unregister(); } const ks=await caches.keys(); for (const k of ks){ await caches.delete(k); } }catch(e){} });
await p.reload({waitUntil:'load'});
await p.waitForTimeout(2000);
console.log('sw cleared');
console.log('mirrors in page', JSON.stringify(await p.evaluate(()=>window.LESSON_MIRRORS)));
await p.evaluate(()=>{const a=[...document.querySelectorAll('a.lrow__link')].find(x=>x.getAttribute('href')==='#l/fiqh/1');a.click();});
await p.waitForTimeout(1000);
await p.evaluate(()=>{const b=[...document.querySelectorAll('button')].find(x=>/تشغيل/.test(x.getAttribute('aria-label')||''));b&&b.click();});
await p.waitForTimeout(9000);
console.log('srcs', JSON.stringify(await p.evaluate(()=>window.__srcs),null,1));
console.log('state', JSON.stringify(await p.evaluate(()=>{const q=s=>{const e=document.querySelector(s);return e?e.textContent.trim():null};return {cur:q('#lp-cur'),play:q('#lp-play')};})));
await b.close();
