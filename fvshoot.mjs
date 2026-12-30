import { chromium } from 'playwright-core';
const b = await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox']});
const c = await b.newContext({viewport:{width:390,height:844},deviceScaleFactor:2});
const p = await c.newPage();
for (const k of ['1','2','3','4']) {
  await p.goto('file:///workspace/fv-options/opt'+k+'.html',{waitUntil:'load'});
  await p.waitForTimeout(700);
  await p.screenshot({path:'/workspace/fv-options/fv-opt'+k+'.png'});
}
await b.close();
