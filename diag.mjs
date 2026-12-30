import { chromium } from 'playwright-core';
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
await ctx.addInitScript(() => { try { localStorage.setItem('bunyan.intro.v1','1'); } catch(e){} });
const p = await ctx.newPage();
await p.goto('https://binyan.pages.dev/#morning',{waitUntil:'load'}); await p.waitForTimeout(1200);
console.log(JSON.stringify(await p.evaluate(() => {
  const el = document.elementFromPoint(60, 350);
  const stack = document.elementsFromPoint(60,350).slice(0,5).map(e=>{const c=getComputedStyle(e);return {cls:e.className&&e.className.baseVal!==undefined?e.className.baseVal:e.className, bg:c.backgroundColor, bgImg:(c.backgroundImage||'').slice(0,60), pos:c.position};});
  const card = document.querySelector('.card');
  const cs = getComputedStyle(card, '::before');
  return {stack, before:{bg:cs.backgroundColor, border:cs.borderInlineStart, content:cs.content, pos:cs.position, inset:cs.inset}};
})));
await b.close();
