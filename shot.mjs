import { chromium } from 'playwright-core';
const base = process.env.BASE || 'http://127.0.0.1:8099';
const out = process.env.OUT || '/workspace/shots';
import fs from 'fs';
fs.mkdirSync(out, { recursive: true });
const shots = JSON.parse(process.env.SHOTS || '[]');
const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--hide-scrollbars'] });
const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
await ctx.addInitScript(() => { try { localStorage.setItem('bunyan.intro.v1', '1'); } catch (e) {} });
const page = await ctx.newPage();
for (const s of shots) {
  await page.goto(base + s.path, { waitUntil: 'load' });
  await page.waitForTimeout(700);
  if (s.scroll) { await page.evaluate((y) => window.scrollTo(0, y), s.scroll); await page.waitForTimeout(300); }
  if (s.click) { await page.click(s.click); await page.waitForTimeout(600); }
  await page.screenshot({ path: `${out}/${s.name}.png` });
  // report geometry of key elements
  const info = await page.evaluate(() => {
    const bar = document.querySelector('.tabbar');
    const sheet = document.querySelector('.sheet__panel');
    const r = bar ? bar.getBoundingClientRect() : null;
    const sr = sheet ? sheet.getBoundingClientRect() : null;
    return {
      bar: r ? { top: Math.round(r.top), h: Math.round(r.height), w: Math.round(r.width) } : null,
      sheet: sr ? { top: Math.round(sr.top), h: Math.round(sr.height) } : null,
      docH: document.documentElement.scrollHeight,
      bodyPadBottom: getComputedStyle(document.body).paddingBottom,
      activeTabs: [...document.querySelectorAll('.tabbar__tab[aria-current="page"]')].map(e => e.textContent.trim()),
      expanded: document.getElementById('tab-more') ? document.getElementById('tab-more').getAttribute('aria-expanded') : null,
      overflowX: document.documentElement.scrollWidth > window.innerWidth,
      errors: window.__errs || []
    };
  });
  console.log(s.name, JSON.stringify(info));
}
await browser.close();
