import { chromium } from 'playwright-core';
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
async function shot(name, preset) {
  const c = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  if (preset) await c.addInitScript(() => { try { localStorage.setItem('bunyan.intro.v1','1'); } catch(e){} });
  const p = await c.newPage();
  await p.goto('https://binyan.pages.dev/',{waitUntil:'load'}); await p.waitForTimeout(1500);
  console.log(name, '->', p.url());
  await p.screenshot({path:'/workspace/final/'+name+'.png'});
  await c.close();
}
await shot('root-fresh', false);
await shot('root-returning', true);
await b.close();
