import { chromium } from 'playwright-core';
const b = await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox']});
const c = await b.newContext({viewport:{width:390,height:844},deviceScaleFactor:2,isMobile:true,hasTouch:true});
const p = await c.newPage();
await p.addInitScript(()=>{try{localStorage.setItem('bunyan.intro.v1','1')}catch(e){} });
await p.goto('http://127.0.0.1:8099/index.html',{waitUntil:'load'});
await p.waitForTimeout(1500);
console.log(JSON.stringify(await p.evaluate(()=>{
  const r=document.querySelector('.fvb'); const b=r.getBoundingClientRect();
  const el=document.elementFromPoint(Math.round(b.x+b.width/2), Math.round(b.y+b.height/2));
  const cs=getComputedStyle(r);
  return {rect:[Math.round(b.x),Math.round(b.y),Math.round(b.width),Math.round(b.height)], topEl: el? el.tagName+'.'+el.className : null, pe:cs.pointerEvents, z:cs.zIndex, pos:cs.position};
})));
// dispatch synthetic pointer events directly
console.log(JSON.stringify(await p.evaluate(()=>{
  const r=document.querySelector('.fvb');
  const b=r.getBoundingClientRect();
  const mk=(t,x,y)=>new PointerEvent(t,{bubbles:true,cancelable:true,pointerId:1,clientX:x,clientY:y,pointerType:'touch',isPrimary:true});
  r.dispatchEvent(mk('pointerdown', b.x+40, b.y+20));
  window.dispatchEvent(mk('pointermove', b.x+40, b.y-200));
  window.dispatchEvent(mk('pointerup', b.x+40, b.y-200));
  const r2=r.getBoundingClientRect();
  return {after:[Math.round(r2.x),Math.round(r2.y)], stored:localStorage.getItem('binyan.fv')};
})));
await b.close();
