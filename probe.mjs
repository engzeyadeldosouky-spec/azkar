import { chromium } from 'playwright-core';
const b = await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox']});
const c = await b.newContext({viewport:{width:390,height:844},deviceScaleFactor:2,isMobile:true,hasTouch:true});
await c.addInitScript(()=>{try{localStorage.setItem('bunyan.intro.v1','1')}catch(e){}});
const p = await c.newPage();
await p.goto('http://127.0.0.1:8099/index.html#morning',{waitUntil:'load'});
await p.waitForTimeout(1200);
console.log(JSON.stringify(await p.evaluate(()=>{
 const panel=document.querySelector('#panel');
 const cards=[...document.querySelectorAll('#panel .card')];
 const a=cards[0].getBoundingClientRect(), b2=cards[1].getBoundingClientRect();
 const cs=getComputedStyle(cards[0]); const ps=getComputedStyle(panel);
 return {panel:{display:ps.display,gap:ps.gap,padding:ps.padding,bg:ps.backgroundColor,border:ps.borderColor},
   card:{mb:cs.marginBottom,bg:cs.backgroundImage.slice(0,60),border:cs.borderColor,padding:cs.padding},
   gapBetween: Math.round(b2.top-a.bottom)};
}),null,1));
await b.close();
