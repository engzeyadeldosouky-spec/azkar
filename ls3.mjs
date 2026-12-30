import { chromium } from 'playwright-core';
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox','--autoplay-policy=no-user-gesture-required'] });
const c = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
const p = await c.newPage();
const errs=[]; p.on('pageerror',e=>errs.push(e.message.slice(0,100)));
await p.goto('https://binyan.pages.dev/lessons',{waitUntil:'load'}); await p.waitForTimeout(2500);
console.log('code button:', await p.evaluate(()=>document.body.innerText.includes('كود الدروس')));
const courses = await p.evaluate(()=>document.querySelectorAll('a[href^="#c/"]').length);
console.log('courses:', courses);
await p.screenshot({path:'/workspace/final/live-lessons.png'});
if (courses) { await p.click('a[href^="#c/"]'); await p.waitForTimeout(900); }
const nl = await p.evaluate(()=>document.querySelectorAll('a[href^="#l/"]').length);
console.log('lessons:', nl);
if (nl) { await p.click('a[href^="#l/"]'); await p.waitForTimeout(3000); }
console.log('audio:', await p.evaluate(()=>{ const a=document.querySelector('audio'); return a? {src:(a.src||'').slice(0,80), paused:a.paused, t:Math.round(a.currentTime)} : 'none'; }));
console.log('errors:', JSON.stringify(errs.slice(0,2)));
await p.screenshot({path:'/workspace/final/live-lesson-playing.png'});
await b.close();
