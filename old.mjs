import { chromium } from 'playwright-core';
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
await ctx.addInitScript(() => { try { localStorage.setItem('bunyan.intro.v1','1'); } catch(e){} });
const p = await ctx.newPage();
await p.goto('https://c40a3d5d.binyan.pages.dev/#morning',{waitUntil:'load'}); await p.waitForTimeout(1200);
await p.screenshot({path:'/workspace/after2/old-dec26.png'});
console.log('shot'); await b.close();
