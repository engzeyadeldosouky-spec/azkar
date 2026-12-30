import { chromium } from 'playwright-core';
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
const res={};
for (const [tag,url] of [['new','https://binyan.pages.dev/#morning'],['old','https://c40a3d5d.binyan.pages.dev/#morning']]) {
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1 });
  await ctx.addInitScript(() => { try { localStorage.setItem('bunyan.intro.v1','1'); } catch(e){} });
  const p = await ctx.newPage();
  await p.goto(url,{waitUntil:'load'}); await p.waitForTimeout(1500);
  res[tag] = await p.evaluate(() => {
    const card = document.querySelector('#panel .card');
    if(!card) return 'no card';
    const r = card.getBoundingClientRect();
    const all = [card, ...card.querySelectorAll('*')];
    const rows = all.map(e => { const c=getComputedStyle(e), b=e.getBoundingClientRect();
      return {cls:(e.className||'').toString().slice(0,30), bg:c.backgroundColor, bgimg:(c.backgroundImage||'').slice(0,46), border:c.borderTopWidth+' '+c.borderTopColor, x:Math.round(b.x-r.x), y:Math.round(b.y-r.y), w:Math.round(b.width), h:Math.round(b.height)};
    });
    const before = getComputedStyle(card,'::before');
    return {cardH:Math.round(r.height), cardPad:getComputedStyle(card).padding, before:{bg:before.backgroundColor,bgimg:(before.backgroundImage||'').slice(0,60),inset:before.inset,w:before.width,border:before.borderTopWidth+' '+before.borderTopColor+' '+before.borderTopStyle}, rows: rows.filter(o=>o.w>25&&o.h>60)};
  });
  await ctx.close();
}
console.log(JSON.stringify(res,null,1).slice(0,2600));
await b.close();
