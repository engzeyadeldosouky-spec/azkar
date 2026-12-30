import { chromium } from 'playwright-core';
const b = await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox']});
const c = await b.newContext({viewport:{width:390,height:844},deviceScaleFactor:2,isMobile:true,hasTouch:true});
const p = await c.newPage();
const errs=[], fails=[];
p.on('console', m=>{ if(m.type()==='error') errs.push(m.text().slice(0,160)); });
p.on('pageerror', e=>errs.push('pageerror: '+String(e).slice(0,160)));
p.on('requestfailed', r=>fails.push('FAIL '+r.url().slice(0,110)+' :: '+(r.failure()&&r.failure().errorText)));
p.on('response', r=>{ if(r.status()>=400 && !r.url().includes('/api/admin')) fails.push(r.status()+' '+r.url().slice(0,110)); });
await p.goto('https://binyan.pages.dev/lessons.html',{waitUntil:'load'});
await p.waitForTimeout(2500);
// open first course
const clicked = await p.evaluate(()=>{const els=[...document.querySelectorAll('a,button,[role=button]')];const t=els.find(e=>e.textContent.includes('الفقه الميسر'));if(t){t.click();return t.textContent.trim().slice(0,40);}return null;});
console.log('clicked', clicked);
await p.waitForTimeout(2000);
console.log('URL', p.url());
console.log('BODY', (await p.evaluate(()=>document.body.innerText)).replace(/\s+/g,' ').slice(0,500));
await p.screenshot({path:'/workspace/final/les2.png'});
// try opening a lesson
const lesson = await p.evaluate(()=>{const els=[...document.querySelectorAll('a,button,[role=button],li')];const t=els.find(e=>/الدرس\s*[١1]|درس\s*[١1]/.test(e.textContent)&&e.textContent.length<80);if(t){t.click();return t.textContent.trim().slice(0,60);}return null;});
console.log('lesson', lesson);
await p.waitForTimeout(4000);
console.log('BODY2', (await p.evaluate(()=>document.body.innerText)).replace(/\s+/g,' ').slice(0,500));
console.log('AUDIO', JSON.stringify(await p.evaluate(()=>{const a=[...document.querySelectorAll('audio,video')];return a.map(x=>({tag:x.tagName,src:(x.currentSrc||x.src||'').slice(0,80),paused:x.paused,t:+x.currentTime.toFixed(2),dur:+(x.duration||0).toFixed(1),ready:x.readyState,err:x.error&&x.error.code}));})));
console.log('ERRS', JSON.stringify(errs.slice(0,6)));
console.log('FAILS', JSON.stringify(fails.slice(0,6)));
await p.screenshot({path:'/workspace/final/les3.png'});
await b.close();
