import { chromium } from 'playwright-core';
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox','--autoplay-policy=no-user-gesture-required'] });
const c = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
await c.addInitScript(() => { try { localStorage.setItem('bunyan.intro.v1','1'); } catch(e){} });
const p = await c.newPage();
const reqs=[]; p.on('response', r => { const u=r.url(); if (/\.mp3|lesson\?id=/.test(u)) reqs.push(r.status()+' '+u.slice(0,90)); });
await p.goto('http://127.0.0.1:8099/lessons.html',{waitUntil:'load'}); await p.waitForTimeout(2500);
console.log('code button present:', await p.evaluate(()=>document.body.innerText.includes('كود الدروس')));
console.log('courses:', await p.evaluate(()=>document.querySelectorAll('a[href^="#c/"]').length));
await p.click('a[href^="#c/"]'); await p.waitForTimeout(800);
const lessons = await p.evaluate(()=>document.querySelectorAll('a[href^="#l/"]').length);
console.log('lessons in course:', lessons);
if (lessons) { await p.click('a[href^="#l/"]'); await p.waitForTimeout(2500); }
console.log('audio src:', await p.evaluate(()=>{ const a=document.querySelector('audio'); return a? a.src.slice(0,100) : 'no audio el'; }));
console.log('code section visible:', await p.evaluate(()=>{const s=document.getElementById('ls-code'); return s? !s.hidden : 'none';}));
console.log('requests:', JSON.stringify(reqs.slice(0,3)));
await p.screenshot({path:'/workspace/final/lessons-local.png'});
await b.close();
