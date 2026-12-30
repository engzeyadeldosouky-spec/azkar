import { chromium } from 'playwright-core';
const b = await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox']});
const c = await b.newContext({viewport:{width:390,height:844},deviceScaleFactor:2,isMobile:true,hasTouch:true});
await c.addInitScript(()=>{try{localStorage.setItem('bunyan.intro.v1','1')}catch(e){}});
const p = await c.newPage();
const base = process.argv[2] || 'http://127.0.0.1:8099/index.html';
await p.goto(base,{waitUntil:'load'});
await p.waitForTimeout(1800);
const info = () => p.evaluate(()=>{const r=document.querySelector('.fvb'); if(!r) return 'none'; const b=r.getBoundingClientRect(); const bar=document.querySelector('.tabbar'); const bb=bar?bar.getBoundingClientRect():null; return {box:[Math.round(b.x),Math.round(b.y),Math.round(b.width),Math.round(b.height)], text:r.innerText.replace(/\s+/g,' ').trim(), tabTop: bb?Math.round(bb.top):null, hidden:r.classList.contains('is-gone'), size:r.getAttribute('data-size')};});
console.log('initial', JSON.stringify(await info()));
await p.screenshot({path:'/workspace/final/fvb-live.png'});
// next image
await p.evaluate(()=>{document.querySelectorAll('.fvb__btn')[1].click();});
await p.waitForTimeout(300);
// hide
await p.evaluate(()=>{const b=document.querySelectorAll('.fvb__btn'); b[b.length-1].click();});
await p.waitForTimeout(300);
console.log('hidden', JSON.stringify(await info()), 'handle', await p.evaluate(()=>!!document.querySelector('.fvb-handle.is-on')));
await p.evaluate(()=>document.querySelector('.fvb-handle').click());
await p.waitForTimeout(300);
console.log('shown', JSON.stringify(await info()));
// drag
const box = await p.evaluate(()=>{const r=document.querySelector('.fvb').getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2};});
await p.mouse.move(box.x, box.y); await p.mouse.down(); await p.mouse.move(box.x-40, box.y-260, {steps:10}); await p.mouse.up();
await p.waitForTimeout(400);
console.log('dragged', JSON.stringify(await info()), 'stored', await p.evaluate(()=>localStorage.getItem('binyan.fv')));
await p.reload({waitUntil:'load'}); await p.waitForTimeout(1500);
console.log('after reload', JSON.stringify(await info()));
await p.screenshot({path:'/workspace/final/fvb-dragged.png'});
await b.close();
