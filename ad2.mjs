import { chromium } from 'playwright-core';
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
const c = await b.newContext({ viewport:{width:390,height:844}, deviceScaleFactor:2, isMobile:true, hasTouch:true });
await c.addInitScript(()=>{ try{
  const d=new Date(); const k=d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
  localStorage.setItem('bunyan.intro.v1','1');
  localStorage.setItem('adhkar.progress.v1', JSON.stringify({date:k, counts:{morning:{'4':1}}, view:'morning', section:'morning'}));
}catch(e){} });
const p = await c.newPage();
await p.goto('http://127.0.0.1:8099/index.html#morning',{waitUntil:'load'}); await p.waitForTimeout(1300);
console.log('with progress on 12th:', JSON.stringify(await p.evaluate(()=>({cards:document.querySelectorAll('#panel .card').length, more:(document.querySelector('.list__more')||{}).textContent||'none'}))));
await b.close();
