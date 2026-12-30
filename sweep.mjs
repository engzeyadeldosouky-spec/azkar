import { chromium } from 'playwright-core';
const pages = process.argv.slice(2);
const b = await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox']});
for (const u of pages) {
  const c = await b.newContext({viewport:{width:390,height:844}});
  const p = await c.newPage();
  const errs=[], bad=[];
  p.on('console', m=>{ if(m.type()==='error') errs.push(m.text().slice(0,90)); });
  p.on('pageerror', e=>errs.push('pageerror '+String(e).slice(0,90)));
  p.on('response', r=>{ if(r.status()>=400 && !/api\/admin/.test(r.url())) bad.push(r.status()+' '+r.url().replace('https://binyan.pages.dev','').slice(0,60)); });
  await p.goto('https://binyan.pages.dev/'+u,{waitUntil:'load'}).catch(e=>errs.push('nav fail'));
  await p.waitForTimeout(1800);
  console.log(u.padEnd(18), 'errs='+errs.length, JSON.stringify(errs.slice(0,2)), 'bad='+JSON.stringify(bad.slice(0,3)));
  await c.close();
}
await b.close();
