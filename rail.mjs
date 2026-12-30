import { chromium } from 'playwright-core';
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
const out={};
for (const [tag,url] of [['new','https://binyan.pages.dev/#morning'],['old','https://c40a3d5d.binyan.pages.dev/#morning']]) {
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1 });
  await ctx.addInitScript(() => { try { localStorage.setItem('bunyan.intro.v1','1'); } catch(e){} });
  const p = await ctx.newPage();
  await p.goto(url,{waitUntil:'load'}); await p.waitForTimeout(1200);
  out[tag] = await p.evaluate(() => {
    const card = document.querySelector('.card');
    const r = card.getBoundingClientRect();
    const kids = [...card.querySelectorAll('*')].map(e => { const c=getComputedStyle(e), b=e.getBoundingClientRect();
      return {cls:(e.className||'').toString().slice(0,28), bg:c.backgroundColor, bi:(c.backgroundImage||'').slice(0,40), br:c.borderRadius, x:Math.round(b.x-r.x), y:Math.round(b.y-r.y), w:Math.round(b.width), h:Math.round(b.height), pos:c.position, op:c.opacity};
    }).filter(o=>o.w>20&&o.h>40);
    return {cardH:Math.round(r.height), kids};
  });
  await ctx.close();
}
console.log(JSON.stringify(out,null,1));
await b.close();
