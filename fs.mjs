import { chromium } from 'playwright-core';
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
async function shot(name,url,scroll) {
  const c = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  await c.addInitScript(() => { try { localStorage.setItem('bunyan.intro.v1','1'); } catch(e){} });
  const p = await c.newPage();
  await p.goto(url,{waitUntil:'load'}); await p.waitForTimeout(1800);
  if (scroll) { await p.evaluate(y=>window.scrollTo(0,y), scroll); await p.waitForTimeout(400); }
  await p.screenshot({path:'/workspace/final/'+name+'.png'});
  console.log(name, 'font:', await p.evaluate(()=>getComputedStyle(document.querySelector('#panel .card__text')||document.body).fontFamily));
  await c.close();
}
await shot('font-kursi','https://binyan.pages.dev/#morning',250);
await shot('font-sleep','https://binyan.pages.dev/#cat11',300);
await b.close();
