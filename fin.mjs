import { chromium } from 'playwright-core';
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
async function shot(url, name, scrollY, clip) {
  const c = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  await c.addInitScript(() => { try { localStorage.setItem('bunyan.intro.v1','1'); } catch(e){} });
  const p = await c.newPage();
  await p.goto(url,{waitUntil:'load'}); await p.waitForTimeout(1200);
  await p.evaluate(() => { const e=document.querySelector('[data-cstyle]'); if(e) e.setAttribute('data-cstyle','1'); });
  if(scrollY){ await p.evaluate(y=>window.scrollTo(0,y), scrollY); await p.waitForTimeout(400); }
  const opt = { path: "/workspace/final/"+name+".png" }; if (clip) opt.clip = clip; await p.screenshot(opt);
  await c.close();
}
await shot('https://binyan.pages.dev/#morning','bar-crop',0,{x:0,y:765,width:390,height:79});
await shot('https://binyan.pages.dev/#morning','card-after',700,null);
await shot('https://c40a3d5d.binyan.pages.dev/#morning','card-before',700,null);
console.log('done'); await b.close();
