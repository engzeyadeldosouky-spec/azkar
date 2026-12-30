import { chromium } from 'playwright-core';
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox','--autoplay-policy=no-user-gesture-required'] });
const c = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
const p = await c.newPage();
p.on('console', m => { if (m.type()==='error') console.log('CONSOLE', m.text().slice(0,120)); });
p.on('pageerror', e => console.log('PAGEERROR', e.message.slice(0,150)));
await p.goto('https://binyan.pages.dev/lessons',{waitUntil:'load'}); await p.waitForTimeout(1800);
await p.click('a[href^="#c/"]'); await p.waitForTimeout(700);
await p.click('a[href^="#l/"]'); await p.waitForTimeout(800);
await p.click('#lp-play');
for (let i=0;i<8;i++) { await p.waitForTimeout(2500); console.log(i, JSON.stringify(await p.evaluate(()=>({cur:document.getElementById('lp-cur').textContent, btn:document.getElementById('lp-play').textContent, bar:document.querySelector('.np')? document.querySelector('.np').hidden : 'no-np'})))); }
await p.screenshot({path:'/workspace/final/dl-played3.png'});
await b.close();
