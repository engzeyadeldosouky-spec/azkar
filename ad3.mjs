import { chromium } from 'playwright-core';
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
const c = await b.newContext({ viewport:{width:390,height:844}, deviceScaleFactor:2, isMobile:true, hasTouch:true });
await c.addInitScript(()=>{ try{ localStorage.setItem('bunyan.intro.v1','1'); }catch(e){} });
const p = await c.newPage();
await p.goto('https://binyan.pages.dev/#morning',{waitUntil:'load'}); await p.waitForTimeout(1500);
await p.screenshot({path:'/workspace/final/adh-live-top.png'});
const btn = await p.$('.list__more'); if (btn) { await btn.scrollIntoViewIfNeeded(); await p.waitForTimeout(500); }
await p.screenshot({path:'/workspace/final/adh-live-more.png'});
console.log('cards:', await p.evaluate(()=>document.querySelectorAll('#panel .card').length));
await b.close();
