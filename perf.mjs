import { chromium } from 'playwright-core';
const b = await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox']});

async function run(url, blockPlayer) {
  const c = await b.newContext({viewport:{width:390,height:844},deviceScaleFactor:1,isMobile:true,hasTouch:true});
  const p = await c.newPage();
  const cdp = await c.newCDPSession(p);
  await cdp.send('Network.enable');
  await cdp.send('Network.emulateNetworkConditions', { offline:false, latency:150, downloadThroughput: 1.6*1024*1024/8, uploadThroughput: 750*1024/8 });
  await p.addInitScript(()=>{try{localStorage.setItem('bunyan.intro.v1','1')}catch(e){}});
  const reqs = [];
  p.on('requestfinished', async r => { try { const s = await r.sizes(); reqs.push({url:r.url(), body:s.responseBodySize||0, head:s.responseHeadersSize||0}); } catch(e){} });
  if (blockPlayer) await p.route('**/{float-video.js,float-video.css}', r=>r.abort());
  const t0 = Date.now();
  await p.goto(url, {waitUntil:'load'});
  await p.waitForTimeout(4000);
  const perf = await p.evaluate(()=>({
    fcp: (performance.getEntriesByName('first-contentful-paint')[0]||{}).startTime||null,
    dcl: performance.timing.domContentLoadedEventEnd - performance.timing.navigationStart,
    load: performance.timing.loadEventEnd - performance.timing.navigationStart,
    lcp: (performance.getEntriesByType('largest-contentful-paint').slice(-1)[0]||{}).startTime||null
  }));
  const total = reqs.reduce((a,x)=>a+x.body+x.head,0);
  const top = reqs.slice().sort((a,b)=>b.body-a.body).slice(0,5).map(x=>({u:x.url.replace('https://binyan.pages.dev',''), kb:Math.round(x.body/1024)}));
  const player = reqs.filter(x=>/float-video|media\/scenes/.test(x.url)).map(x=>({u:x.url.replace('https://binyan.pages.dev',''), kb:Math.round(x.body/1024)}));
  await c.close();
  return {url, n:reqs.length, kb:Math.round(total/1024), top, player, perf, wall: Date.now()-t0};
}

const pages = ['https://binyan.pages.dev/','https://binyan.pages.dev/#morning','https://binyan.pages.dev/lessons'];
for (const u of pages) {
  const a = await run(u,false);
  console.log(JSON.stringify({page:a.url, requests:a.n, kb:a.kb, top:a.top, playerKB:a.player.reduce((s,x)=>s+x.kb,0), playerItems:a.player, perf:a.perf}));
}
await b.close();
