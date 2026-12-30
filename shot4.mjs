import { chromium } from 'playwright-core';
const b = await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox']});
const c = await b.newContext({viewport:{width:390,height:844},deviceScaleFactor:2,isMobile:true,hasTouch:true});
await c.addInitScript(()=>{try{localStorage.setItem('bunyan.intro.v1','1')}catch(e){}});
const p = await c.newPage();
await p.goto('http://127.0.0.1:8099/index.html#morning',{waitUntil:'load'});
await p.waitForTimeout(1300);
console.log(JSON.stringify(await p.evaluate(()=>{const c=[...document.querySelectorAll('#panel .card')];return {counts:c.map(el=>el.querySelector('.card__count').textContent), widths:c.map(el=>Math.round(el.querySelector('.card__count').getBoundingClientRect().width))};})));
await b.close();
