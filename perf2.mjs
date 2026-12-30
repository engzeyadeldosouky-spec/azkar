import { chromium } from 'playwright-core';
const b = await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox']});
async function run(url, block) {
  const c = await b.newContext({viewport:{width:390,height:844},deviceScaleFactor:1,isMobile:true,hasTouch:true});
  const p = await c.newPage();
  const cdp = await c.newCDPSession(p);
  await cdp.send('Network.enable');
  await cdp.send('Network.emulateNetworkConditions', { offline:false, latency:150, downloadThroughput:1.6*1024*1024/8, uploadThroughput:750*1024/8 });
  await p.addInitScript(()=>{ try{localStorage.setItem('bunyan.intro.v1','1')}catch(e){} window.__lcp=0; new PerformanceObserver(l=>{for(const e of l.getEntries()){window.__lcp=e.startTime;}}).observe({type:'largest-contentful-paint',buffered:true}); });
  const reqs=[];
  p.on('requestfinished', async r=>{ try{ const s=await r.sizes(); reqs.push({url:r.url(), body:s.responseBodySize||0}); }catch(e){} });
  if (block) await p.route('**/{float-video.js,float-video.css,media/scenes/**}', r=>r.abort());
  await p.goto(url,{waitUntil:'load'});
  await p.waitForTimeout(4000);
  const perf = await p.evaluate(()=>({fcp:(performance.getEntriesByName('first-contentful-paint')[0]||{}).startTime||null, lcp: window.__lcp||null, dcl: performance.timing.domContentLoadedEventEnd-performance.timing.navigationStart, load: performance.timing.loadEventEnd-performance.timing.navigationStart}));
  const kb = Math.round(reqs.reduce((a,x)=>a+x.body,0)/1024);
  await c.close();
  return {n:reqs.length, kb, perf};
}
for (const u of ['https://binyan.pages.dev/','https://binyan.pages.dev/#morning','https://binyan.pages.dev/lessons']) {
  const on = await run(u,false);
  const off = await run(u,true);
  console.log(JSON.stringify({page:u.replace('https://binyan.pages.dev','')||'/', withPlayer:on, withoutPlayer:off, deltaKB:on.kb-off.kb, deltaReq:on.n-off.n}));
}
await b.close();
