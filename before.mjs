import { chromium } from 'playwright-core';
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
await ctx.addInitScript(() => { try { localStorage.setItem('bunyan.intro.v1','1'); } catch(e){} });
const p = await ctx.newPage();
const shots=[['live-before-index','https://binyan.pages.dev/index.html#morning',0],['live-before-card','https://binyan.pages.dev/index.html#morning',900],['live-before-hadith','https://binyan.pages.dev/hadith.html',0]];
for (const [n,u,y] of shots) { await p.goto(u,{waitUntil:'load'}); await p.waitForTimeout(900); if(y){await p.evaluate((yy)=>window.scrollTo(0,yy),y); await p.waitForTimeout(300);} await p.screenshot({path:'/workspace/before/'+n+'.png'}); }
console.log('done');
await b.close();
