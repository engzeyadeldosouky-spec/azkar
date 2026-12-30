import { chromium } from 'playwright-core';
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
const c = await b.newContext({ viewport:{width:390,height:844}, deviceScaleFactor:1, isMobile:true, hasTouch:true });
await c.addInitScript(()=>{ try{ localStorage.setItem('bunyan.intro.v1','1'); }catch(e){} });
const p = await c.newPage();
for (const u of ['/','/quran.html','/hadith.html','/seerah.html','/salah.html','/qibla.html','/kutub.html','/minshawi']) {
  const errs=[]; const h=(e)=>errs.push(e.message.slice(0,90)); p.on('pageerror',h);
  await p.goto('https://binyan.pages.dev'+u,{waitUntil:'load'}); await p.waitForTimeout(1500);
  const info = await p.evaluate(()=>({bar: !!document.querySelector('.tabbar'), sheet: !!document.getElementById('more-sheet')}));
  console.log(u, JSON.stringify(info), 'errors:', JSON.stringify(errs.slice(0,2)));
  p.off('pageerror',h);
}
await b.close();
