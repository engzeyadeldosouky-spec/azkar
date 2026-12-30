import { chromium } from 'playwright-core';
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox','--autoplay-policy=no-user-gesture-required'] });
const c = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
const p = await c.newPage();
const media=[]; p.on('response', r => { const u=r.url(); if (/lesson\?id=|\.mp3/.test(u)) media.push(r.status()+' '+r.headers()['content-type']+' '+u.slice(0,70)); });
await p.goto('https://binyan.pages.dev/lessons',{waitUntil:'load'}); await p.waitForTimeout(2000);
await p.click('a[href^="#c/"]'); await p.waitForTimeout(700);
await p.click('a[href^="#l/"]'); await p.waitForTimeout(900);
const before = await p.evaluate(()=>document.body.innerText.match(/[٠-٩0-9]{1,2}:[٠-٩0-9]{2}/g));
console.log('times before:', JSON.stringify(before));
const playBtn = await p.$('.ls__play, button[aria-label*="تشغيل"], .ls__big');
if (playBtn) { await playBtn.click(); } else { console.log('no play button found'); }
await p.waitForTimeout(4000);
const after = await p.evaluate(()=>document.body.innerText.match(/[٠-٩0-9]{1,2}:[٠-٩0-9]{2}/g));
console.log('times after:', JSON.stringify(after));
console.log('media requests:', JSON.stringify(media.slice(0,3)));
console.log('audio els:', await p.evaluate(()=>document.querySelectorAll('audio').length));
await p.screenshot({path:'/workspace/final/lesson-playing2.png'});
await b.close();
