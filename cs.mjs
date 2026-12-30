import { chromium } from 'playwright-core';
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
for (const [t,u] of [['new','https://binyan.pages.dev/#morning'],['old','https://c40a3d5d.binyan.pages.dev/#morning']]) {
const c = await b.newContext({ viewport: { width: 390, height: 844 } });
await c.addInitScript(() => { try { localStorage.setItem('bunyan.intro.v1','1'); } catch(e){} });
const p = await c.newPage(); await p.goto(u,{waitUntil:'load'}); await p.waitForTimeout(1000);
console.log(t, await p.evaluate(() => { const e=document.querySelector('[data-cstyle]'); return e? (e.tagName+' '+e.getAttribute('data-cstyle')) : 'none'; }));
await c.close(); }
await b.close();
