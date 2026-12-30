import { chromium } from 'playwright-core';
const b = await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox']});
const c = await b.newContext({viewport:{width:390,height:844}});
const p = await c.newPage();
await p.goto('https://binyan.pages.dev/lessons',{waitUntil:'load'});
await p.waitForTimeout(2000);
console.log(JSON.stringify(await p.evaluate(async()=>{
  const r = await fetch('/api/lessons').then(x=>x.json());
  const l = r.lessons.find(x=>x.id==='fiqh-01');
  const m = String(l.audio||'').match(/[?&]id=([^&]+)/);
  return {mirrorKeys:Object.keys(window.LESSON_MIRRORS||{}).length, audio:l.audio, parsed: m?decodeURIComponent(m[1]):null, has: !!(window.LESSON_MIRRORS||{})['fiqh-01']};
}),null,1));
await b.close();
