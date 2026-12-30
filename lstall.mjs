import { chromium } from 'playwright-core';
const b = await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox','--autoplay-policy=no-user-gesture-required']});
const c = await b.newContext({viewport:{width:390,height:844},deviceScaleFactor:2,isMobile:true,hasTouch:true});
const p = await c.newPage();
await p.addInitScript(()=>{ const of=window.fetch; window.fetch=function(u,o){ if(String(u).includes('workers.dev/lesson')){ return new Promise(function(){}); } return of.apply(this,arguments); }; });
await p.goto('https://binyan.pages.dev/lessons#c/fiqh',{waitUntil:'load'});
await p.waitForTimeout(2000);
await p.evaluate(()=>document.querySelector('a.lrow__link').click());
await p.waitForTimeout(1200);
const t0=Date.now();
await p.evaluate(()=>{const b=[...document.querySelectorAll('button')].find(x=>/تشغيل/.test(x.getAttribute('aria-label')||''));b&&b.click();});
for (let i=0;i<12;i++){
  await p.waitForTimeout(1000);
  const st=await p.evaluate(()=>{const aud=[...document.querySelectorAll('audio')].map(a=>({t:+a.currentTime.toFixed(1),paused:a.paused,src:(a.currentSrc||'').slice(0,60)}));const toast=[...document.querySelectorAll('*')].filter(e=>/بنشغّل من النت|التحميل بطيء/.test(e.textContent)&&e.children.length===0).map(e=>e.textContent.trim());const play=document.querySelector('#lp-play');return {aud,toast:toast.slice(0,1),playTxt:play?play.textContent.trim():null};});
  console.log((i+1)+'s', JSON.stringify(st));
  if (st.aud.some(a=>!a.paused&&a.t>0)) { console.log('STREAM PLAYING after', ((Date.now()-t0)/1000).toFixed(1)+'s'); break; }
}
await p.screenshot({path:'/workspace/final/les-stall.png'});
await b.close();
